
import express from "express";

import authMiddleware from "../middlewares/auth.js";
import { generateResponse } from "../controllers/controller.chat.js";



const router = express.Router();

// Protected
router.post("/", authMiddleware, generateResponse);

export default router;