import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf"
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { MongoDBAtlasVectorSearch } from "@langchain/mongodb"
import { MongoClient } from "mongodb";
import { MistralAIEmbeddings } from "@langchain/mistralai";
import Document from "../models/document.js";

import dotenv from "dotenv"
import mongoose from "mongoose";
dotenv.config();


//MISTRAL MODEL FOR EMBEDDING
const embeddings = new MistralAIEmbeddings({
  model: "mistral-embed"
});


// MONGODB AS VECTOR DB
const client = new MongoClient(process.env.MONGOD_ATLAS_URI);

export const collection = client
  .db(process.env.MONGODB_ATLAS_DB_NAME)
  .collection(process.env.MONGODB_ATLAS_COLLECTION_NAME);

export const vectorStore = new MongoDBAtlasVectorSearch(embeddings, {
  collection,
  indexName: "vector_index",
  textKey: "text",
  embeddingKey: "embedding",
});


const analyzeChunk = async (chunkText) => {

  const text = chunkText.toLowerCase();

  // clause detection
  const clauseKeywords = {
    termination: ["terminate", "termination", "notice period", "cancellation", "end of agreement"],
    payment: ["payment", "invoice", "fee", "salary", "compensation", "billing", "refund"],
    confidentiality: ["confidential", "non-disclosure", "nda", "trade secret", "proprietary"],
    liability: ["liability", "liable", "damages", "indemnify", "indemnification", "negligence"],
    jurisdiction: ["jurisdiction", "governing law", "courts of", "arbitration", "dispute resolution"],
    intellectual_property: ["intellectual property", "copyright", "patent", "trademark", "ownership of work"],
  };

  let clauseType = "general";

  for (const [type, keywords] of Object.entries(clauseKeywords)) {
    if (keywords.some(kw => text.includes(kw))) {
      clauseType = type;
      break;
    }
  }

  // risk detection
  const highRiskKeywords = ["not exceed one month", "immediate termination", "no liability", "unlimited liability", "irrevocable"];
  const mediumRiskKeywords = ["auto renew", "automatically renew", "foreign jurisdiction", "3% per month", "penalty"];
  const lowRiskKeywords = ["30 days notice", "60 days notice", "net 30", "net 60", "mutual agreement"];

  let riskFlag = "none";
  let riskReason = null;

  if (highRiskKeywords.some(kw => text.includes(kw))) {
    riskFlag = "high";
    riskReason = "Contains potentially high risk terms";
  } else if (mediumRiskKeywords.some(kw => text.includes(kw))) {
    riskFlag = "medium";
    riskReason = "Contains terms that need review";
  } else if (lowRiskKeywords.some(kw => text.includes(kw))) {
    riskFlag = "low";
    riskReason = "Standard terms — low risk";
  }

  return { clauseType, riskFlag, riskReason };
};

export const uploadDocument = async (req, res) => {
  try {
    const file = req.files.file;;
    const userId = req.user._id;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded"
      });
    }

    const mongoUserId = new mongoose.Types.ObjectId(userId)

    //upload document on cloud
    const userDoc = new Document({
      user_id: mongoUserId,
      filename: file.name,
      fileUrl: file.tempFilePath,           // local path from multer
      status: "uploading",
    });
    await userDoc.save();             // save to DB immediately

    const documentId = userDoc._id.toString();

    // step 2 — update status to processing
    await Document.updateOne(
      { _id: documentId },
      { $set: { status: "processing" } }
    );

    const filePath = file.tempFilePath;
    // create chunks and save
    const loader = new PDFLoader(filePath, { splitPages: true });
    const docs = await loader.load()

    // Create small chunks
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 500,
      chunkOverlap: 100
    })

    const texts = await textSplitter.splitDocuments(docs);

    if (texts.length === 0) {
      await Document.updateOne(
        { _id: documentId },
        { $set: { status: "failed" } }
      );
      return res.status(400).json({
        success: false,
        message: "No content found in PDF"
      });
    }

    const chunksToStore = await Promise.all(
      texts.map(async (chunk, index) => {

        console.log("chunk", chunk);

        const analysis = await analyzeChunk(chunk.pageContent);

        return {
          pageContent: chunk.pageContent,
          metadata: {
            source: file.name,
            pageNumber: chunk.metadata.loc?.pageNumber || null,
            totalPages: chunk.metadata.pdf?.totalPages || null,
            documentId,
            user_id: userId,
            chunkIndex: index,
            clauseType: analysis.clauseType,
            riskFlag: analysis.riskFlag,
            riskReason: analysis.riskReason,
          }
        };
      })
    );

    await vectorStore.addDocuments(chunksToStore);

    const riskSummary = { high: 0, medium: 0, low: 0, none: 0 };
    const clauseSet = new Set();

    chunksToStore.forEach(chunk => {
      const risk = chunk.metadata.riskFlag || "none";
      const clause = chunk.metadata.clauseType || "general";
      riskSummary[risk]++;
      if (clause !== "general") clauseSet.add(clause);
    });

    await Document.updateOne(
      { _id: documentId },
      {
        $set: {
          status: "ready",
          totalChunks: chunksToStore.length,
          totalPages: docs[0]?.metadata?.pdf?.totalPages || null,
          riskSummary,
          clausesSummary: [...clauseSet],
        }
      }
    );


    return res.status(200).json({
      success: true,
      message: "Document uploaded successfully",
      documentId,
      totalChunks: chunksToStore.length,
      riskSummary,
      clausesSummary: [...clauseSet],
    })


  } catch (error) {
    console.log("Error while uploading document:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message
    })
  }

}

export const getAllDocuments = async (req, res) => {
  try {

    const userId = req.user._id;
    const allDocument = await Document.find({ user_id: userId });

    return res.status(200).json({
      message: "Get all document successfully!",
      success: true,
      allDocument
    })

  } catch (error) {
    console.log("Error while getting documents!")
    return res.status(500).json({
      message: error.message,
      success: false
    })
  }

}

export const getDocumentById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    if (!id) {
      return res.status(400).json({ success: false, message: 'Document id required' });
    }

    const doc = await Document.findById(id).lean();
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    // Ensure the document belongs to the requesting user
    if (doc.user_id?.toString() !== userId?.toString()) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    return res.status(200).json({ success: true, document: doc });
  } catch (error) {
    console.error('getDocumentById:', error.message);
    return res.status(500).json({ success: false, message: error.message || 'Failed to load document' });
  }
}

export const deleteDocument = async (req, res) => {
  try {
    const { doc_id } = req.params;
    const user_id = req.user._id;

    if (!doc_id) {
      return res.status(400).json({
        message: "Document Id Require to process request!",
        success: false
      })
    }

    const doc = await Document.findById(doc_id);

    if (!doc) {
      return res.status(400).json({
        message: "Document not found!",
        success: false
      })
    }

    await collection.deleteMany({
      documentId: doc._id.toString()
    })

    await Document.findByIdAndDelete(doc._id);

    return res.status(200).json({
      message: "Document Deleted successfully!",
      success: true
    })

  } catch (error) {
    console.log("Error while deleting documents!", error.message)
    return res.status(500).json({
      message: error.message,
      success: false
    })
  }

}


