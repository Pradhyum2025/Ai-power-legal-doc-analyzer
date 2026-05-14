import mongoose from "mongoose"

//schema
const documentSchema = new mongoose.Schema({

  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  
  filename: {
    type: String,
    required: true,
  },

  totalPages: {
    type: Number,

  },
  fileUrl: {
    type: String,
    default: null,
  },
  totalChunks: {
    type: Number,
    default: 0,

  },
  status: {
    type: String,
    enum: ["uploading", "processing", "ready", "failed"],
    default: "uploading",
  },
  riskSummary: {
    high: { type: Number, default: 0 },
    medium: { type: Number, default: 0 },
    low: { type: Number, default: 0 },
    none: { type: Number, default: 0 },
  },
  clausesSummary: {
    type: [String],
    default: [],
  }
},
  {
    timestamps: true,
  })


//model
const Document = new mongoose.model("Document", documentSchema);

export default Document;