import express from "express";
import authMiddleware from "../middlewares/auth.js";
import { getDashboard } from "../controllers/controller.dashboard.js";

const router = express.Router();

router.get("/", authMiddleware, getDashboard);

export default router;
