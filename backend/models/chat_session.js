import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant", "system"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },

    relaventContent: {
      type: String,
      required: false,
    },
    uploadedDocuments: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
    }],
    timestamp: {
      type: Date,
      default: Date.now,
    }
  },
  { _id: false }
);


const chatSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
 
    mode: {
      type: String,
      enum: ["general", "compare"],
      required: true,
    },
 
    docIds: {
      type: [String],
      default: [],
    },
 
    title: {
      type: String,
      default: null,
    },
 
    messages: {
      type: [messageSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);
 

const ChatSession = new mongoose.model("ChatSession", chatSessionSchema);

export default ChatSession;
