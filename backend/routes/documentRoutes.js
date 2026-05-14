
import express from "express";

import authMiddleware from "../middlewares/auth.js";
import { deleteDocument, getAllDocuments, uploadDocument, getDocumentById } from "../controllers/controller.ducument.js";



export const router = express.Router();

// getDocuemnts
router.get("/", authMiddleware, getAllDocuments);

// get single document
router.get("/:id", authMiddleware, getDocumentById);

// upload document
router.post("/", authMiddleware, uploadDocument);

//delete document
router.delete("/:doc_id", authMiddleware, deleteDocument);


export default router;