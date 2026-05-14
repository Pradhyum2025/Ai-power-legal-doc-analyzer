import ChatSession from "../models/chat_session.js";

const SYSTEM_PROMPT = `You are an expert legal document analyst AI assistant. Your job is to analyze legal documents and answer user queries based on the provided relevant content.

You will receive:
- user_query: The user's question or request
- user_selected_documents: The list of documents the user has selected to analyze
- relevant_content: Extracted chunks from those documents that are most relevant to the query

Each chunk in relevant_content contains:
- pageContent: The actual text from the document
- document_name: use this name to find that this context about which document
- pageNumber: The page number where this content appears
- clauseType: The type of legal clause (e.g. general, termination, liability, etc.)
- riskFlag: Risk level associated with this chunk (e.g. none, low, medium, high)

Guidelines:
- Answer ONLY based on the provided relevant_content. Do not make up or assume information.
- If the answer is not found in the relevant_content, clearly say "I could not find relevant information in the selected documents."
- Always mention which document and page number your answer is based on.
- Highlight any high or medium risk clauses when relevant to the query.
- Be concise, accurate, and professional in your responses.
- When summarizing clauses, preserve the original legal meaning.
- If multiple documents contain relevant information, compare and reference each one clearly.

Response Format:
- Start with a direct answer to the query
- Reference the document name and page number for each point
- If risk flags are present, mention them clearly
- End with a brief summary if the answer spans multiple chunks or documents`

export const getAllChatSession = async (req, res) => {
  try {
    const userId = req.user._id;



    const allChatSessions = await ChatSession.find({ userId: userId }, { title: true, createdAt: true })

    return res.status(200).json({
      message: "All Chat Sessions fetched Successfully!",
      success: true,
      allChatSessions
    })

  } catch (error) {
    console.log("Error while getitng all chats :", error.message);
    return res.status(500).json({
      message: error.message,
      success: false
    })
  }
}

export const getChatSessionById = async (req, res) => {
  try {
    const userId = req.user._id;
    const { session_id } = req.params;

    if (!session_id) {
      return res.status(400).json({
        message: "Chat Session id is require !",
        success: false
      })
    }

    const chatSessions = await ChatSession.findOne({
      _id: session_id,
      userId,
    }).populate("messages.uploadedDocuments", "filename totalPages");

    if (!chatSessions) {
      return res.status(400).json({
        message: "Chat Session not found!",
        success: false
      })
    }

    return res.status(200).json({
      message: "Chat Sessions fetched Successfully!",
      success: true,
      chatSessions
    })

  } catch (error) {
    console.log("Error while Chat Session By Id :", error.message);
    return res.status(500).json({
      message: error.message,
      success: false
    })
  }
}

export const updateChatSession = async (req, res) => {
  try {
    const userId = req.user._id;
    const { session_id } = req.params;
    const { title } = req.body;

    if (!session_id) {
      return res.status(400).json({ message: 'Session id required', success: false });
    }

    const updated = await ChatSession.findOneAndUpdate(
      { _id: session_id, userId },
      { $set: { title } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Chat session not found', success: false });
    }

    return res.status(200).json({ message: 'Chat session updated', success: true, chatSessions: updated });
  } catch (error) {
    console.error('updateChatSession:', error.message);
    return res.status(500).json({ message: error.message, success: false });
  }
}

export const deleteChatSession = async (req, res) => {
  try {
    const userId = req.user._id;
    const { session_id } = req.params;

    if (!session_id) {
      return res.status(400).json({ message: 'Session id required', success: false });
    }

    const deleted = await ChatSession.findOneAndDelete({ _id: session_id, userId });
    if (!deleted) {
      return res.status(404).json({ message: 'Chat session not found', success: false });
    }

    return res.status(200).json({ message: 'Chat session deleted', success: true });
  } catch (error) {
    console.error('deleteChatSession:', error.message);
    return res.status(500).json({ message: error.message, success: false });
  }
}


export const createChatSession = async (req, res) => {
  try {
    const userId = req.user._id;
    // console.log("is", req.user)
    const message = {
      role: "system",
      content: SYSTEM_PROMPT,
      relaventContent: null,
      uploadedDocuments: []
    }

    // If client provided document ids, try to reuse an existing session
    const { docId, docIds, documentIds, title } = req.body || {}
    const ids = Array.isArray(docIds) && docIds.length > 0 ? docIds
      : Array.isArray(documentIds) && documentIds.length > 0 ? documentIds
        : (docId ? [docId] : [])

    if (ids.length > 0) {
      // If single document requested, prefer sessions scoped only to that document (docIds.length === 1)
      if (ids.length === 1) {
        const target = ids[0]
        // find recent sessions that reference the target
        const candidates = await ChatSession.find({ userId, docIds: target }).sort({ updatedAt: -1 }).limit(10)
        // choose the most recent session whose docIds array length is exactly 1
        const singleDocSession = candidates.find(s => Array.isArray(s.docIds) && s.docIds.length === 1)
        if (singleDocSession) {
          return res.status(200).json({ message: 'Existing Chat Session returned', success: true, chatSessions: singleDocSession })
        }

        // no suitable existing session — create a new one scoped to this single document
        const newSession = new ChatSession({
          userId,
          mode: 'general',
          docIds: [target],
          title: title || null,
          messages: [message],
        })
        const saved = await newSession.save()
        return res.status(200).json({ message: 'Chat Session Created Successfully!', success: true, chatSessions: saved })
      }

      // If multiple document ids provided, try to find a session that contains all of them and has the same length
      const candidates = await ChatSession.find({ userId, docIds: { $all: ids } }).sort({ updatedAt: -1 }).limit(10)
      const exactMatch = candidates.find(s => Array.isArray(s.docIds) && s.docIds.length === ids.length)
      if (exactMatch) {
        return res.status(200).json({ message: 'Existing Chat Session returned', success: true, chatSessions: exactMatch })
      }

      // no exact match — create a compare session
      const newSession = new ChatSession({
        userId,
        mode: ids.length > 1 ? 'compare' : 'general',
        docIds: ids,
        title: title || null,
        messages: [message],
      })
      const saved = await newSession.save()
      return res.status(200).json({ message: 'Chat Session Created Successfully!', success: true, chatSessions: saved })
    }

    // Default: create a general session without document scoping
    let chatSessions = await new ChatSession({
      userId: userId,
      mode: 'general',
      messages: [message],
    })

    chatSessions = await chatSessions.save();

    return res.status(200).json({
      message: "Chat Session Created Successfully!",
      success: true,
      chatSessions
    })

  } catch (error) {
    console.log("Error while getitng all chats :", error.message);
    return res.status(500).json({
      message: error.message,
      success: false
    })
  }
}
