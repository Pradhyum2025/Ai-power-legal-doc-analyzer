import express from "express";

import {
  register,
  login,
  getProfile,
} from "../controllers/controller.auth.js";
import authMiddleware from "../middlewares/auth.js";



const router = express.Router();

// Public
router.post("/register", register);
router.post("/login", login);

// Protected
router.get("/profile", authMiddleware, getProfile);

export default router;