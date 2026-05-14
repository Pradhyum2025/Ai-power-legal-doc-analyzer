
import express from "express";

import authMiddleware from "../middlewares/auth.js";
import { createChatSession, getAllChatSession, getChatSessionById, updateChatSession, deleteChatSession } from "../controllers/controller.chat_session.js";
const router = express.Router();

// Protected
router.get("/", authMiddleware, getAllChatSession);

router.get("/:session_id", authMiddleware, getChatSessionById);

router.post("/", authMiddleware, createChatSession);

router.patch("/:session_id", authMiddleware, updateChatSession);
router.delete("/:session_id", authMiddleware, deleteChatSession);

export default router;