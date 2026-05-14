import mongoose from "mongoose";
import ChatSession from "../models/chat_session.js";
import Document from "../models/document.js";
import { callLLM } from "../services/chat.js";
import { vectorStore } from "./controller.ducument.js";

export const generateResponse = async (req, res) => {
  try {
    const { content, documentIds, chatSessionId } = req.body
    const userId = req.user._id

    // -------------------------------------------------------------------------
    // Validation
    // -------------------------------------------------------------------------
    if (!content?.trim()) {
      return res.status(400).json({ success: false, message: 'Please enter a query.' })
    }
    if (!chatSessionId) {
      return res.status(400).json({ success: false, message: 'Chat session ID is required.' })
    }

    const chatSession = await ChatSession.findOne({ _id: chatSessionId, userId })
    if (!chatSession) {
      return res.status(404).json({ success: false, message: 'Chat session not found.' })
    }

    // -------------------------------------------------------------------------
    // Resolve documents
    // -------------------------------------------------------------------------
    const rawIds = Array.isArray(documentIds) && documentIds.length > 0
      ? documentIds
      : chatSession.docIds ?? []

    const validObjectIds = rawIds
      .filter(id => mongoose.Types.ObjectId.isValid(id))
      .map(id => new mongoose.Types.ObjectId(id))

    const validDocs = validObjectIds.length > 0
      ? await Document.find({ _id: { $in: validObjectIds }, user_id: userId })
      : []

    const docCount = validDocs.length

    // -------------------------------------------------------------------------
    // Mode detection
    // -------------------------------------------------------------------------
    const mode = docCount === 0 ? 'general' : docCount === 1 ? 'single' : 'compare'
    console.log(`[generateResponse] mode=${mode} docs=${docCount} query="${content}"`)

    // -------------------------------------------------------------------------
    // Vector search — ONLY for document modes
    // -------------------------------------------------------------------------
    let relevantContext = null

    if (mode !== 'general') {
      const docIdsStr = validDocs.map(d => d._id.toString())
      const topK = mode === 'compare' ? validDocs.length * 3 : 3

      const chunks = await vectorStore.similaritySearch(content, topK, {
        preFilter: {
          documentId: { $in: docIdsStr },
          user_id: { $eq: userId },
        },
      })

      if (chunks.length > 0) {
        relevantContext = chunks
          .map(chunk => [
            `pageContent: ${chunk.pageContent}`,
            `document_name: ${chunk.metadata.source}`,
            `pageNumber: ${chunk.metadata.pageNumber}`,
            `clauseType: ${chunk.metadata.clauseType}`,
            `riskFlag: ${chunk.metadata.riskFlag}`,
          ].join('\n'))
          .join('\n\n---\n\n')
      }
    }

    // -------------------------------------------------------------------------
    // Persist user message
    // -------------------------------------------------------------------------
    const docObjectIds = validDocs.map(d => d._id)

    const userMessage = {
      role: 'user',
      content,
      relaventContent: relevantContext,
      uploadedDocuments: docObjectIds,
      mode,
    }

    const updatedSession = await ChatSession.findByIdAndUpdate(
      chatSession._id,
      {
        ...(chatSession.title ? {} : { title: content.slice(0, 80) }),
        $push: { messages: userMessage },
      },
      { new: true }
    )

    // -------------------------------------------------------------------------
    // Build message history for the LLM
    // -------------------------------------------------------------------------
    const messageHistory = updatedSession.messages.map(msg => {
      if (msg.role === 'user') {
        // No context (general mode OR no matching chunks) — send plain query
        if (!msg.relaventContent) {
          return { role: 'user', content: msg.content }
        }
        // Document mode — attach retrieved context
        return {
          role: 'user',
          content: `query: ${msg.content}\n\nrelevant_content:\n${msg.relaventContent}`,
        }
      }
      return { role: msg.role, content: msg.content }
    })

    // -------------------------------------------------------------------------
    // Inject system prompt as the FIRST message
    // This works regardless of whether callLLM accepts a systemPrompt argument
    // -------------------------------------------------------------------------
    const systemPrompt = buildSystemPrompt(mode, validDocs, relevantContext)

    const messagesForLLM = [
      { role: 'system', content: systemPrompt },
      ...messageHistory,
    ]

    const llmResponse = await callLLM(messagesForLLM)

    // -------------------------------------------------------------------------
    // Persist assistant message & return
    // -------------------------------------------------------------------------
    const assistantMessage = {
      role: llmResponse.role,
      content: llmResponse.content,
      relaventContent: null,
      uploadedDocuments: [],
      mode,
    }

    const finalSession = await ChatSession.findByIdAndUpdate(
      chatSession._id,
      { $push: { messages: assistantMessage } },
      { new: true }
    ).populate('messages.uploadedDocuments', 'filename totalPages')

    return res.status(200).json({
      success: true,
      message: 'Response generated successfully.',
      mode,
      userChat: finalSession.messages,
    })
  } catch (error) {
    console.error('[generateResponse] error:', error.message)
    return res.status(500).json({ success: false, message: error.message })
  }
}

// =============================================================================
// System prompt builder
// =============================================================================
function buildSystemPrompt(mode, docs = [], relevantContext = null) {
  const base = `You are an expert AI legal assistant built into a legal document analysis platform.
Be precise, helpful, and structured. Use numbered lists and clear headings when appropriate.
Always be conversational and friendly — respond naturally to greetings and small talk.`

  // ------ GENERAL ------
  if (mode === 'general') {
    return `${base}

CURRENT MODE: General Conversation (no documents attached)
Rules:
- For greetings, casual questions, or small talk — respond warmly and naturally. Never say you cannot find documents.
- For legal questions — answer from your general legal knowledge, then recommend consulting a qualified lawyer.
- If the question seems document-specific, suggest the user uploads the relevant file.`
  }

  // ------ SINGLE ------
  if (mode === 'single') {
    const docName = docs[0].filename

    if (!relevantContext) {
      return `${base}

CURRENT MODE: Single Document Q&A
Document: "${docName}"
Relevant content: None found for this query.

Rules:
- If the user sent a greeting or casual message, respond warmly and naturally.
- If it is a legal/document question, explain conversationally that this particular query didn't match any content in "${docName}", and offer to help with something else or suggest rephrasing.
- NEVER respond with only "I could not find relevant information in the selected documents." — always be helpful and conversational.`
    }

    return `${base}

CURRENT MODE: Single Document Q&A
Document: "${docName}"

Rules:
- Answer strictly based on the relevant_content provided in the user message.
- Cite page numbers and clause types for every referenced section.
- Flag high-risk clauses explicitly.
- If the user sends a greeting or casual message alongside a query, respond warmly first.`
  }

  // ------ COMPARE ------
  const docList = docs.map((d, i) => `  ${i + 1}. "${d.filename}"`).join('\n')
  return `${base}

CURRENT MODE: Multi-Document Comparison
Documents:
${docList}

Rules:
- Compare side by side where relevant, attributing every point to its source document and page.
- Highlight agreements, conflicts, and key differences.
- End with a brief recommendation on which document has more favorable terms.
- For greetings or casual messages, respond warmly before diving into analysis.`
}