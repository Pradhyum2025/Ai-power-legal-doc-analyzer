import express from "express";
import dotenv from "dotenv";
import cors from "cors";

//routers
import authRouter from "./routes/authRoutes.js"
import docRouter from "./routes/documentRoutes.js"
import chatRouter from "./routes/chatRoutes.js"
import chatSessionRouter from "./routes/chat_sessionRoutes.js"
import dashboardRouter from "./routes/dashboardRoutes.js"
import { connectDB } from "./config/connectDB.js";
import fileUpload from "express-fileupload";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const clientOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// Middleware
app.use(
  cors({
    origin: clientOrigins.length === 1 ? clientOrigins[0] : clientOrigins,
    credentials: true,
  })
);
app.use(express.json())
// parse urlencoded bodies (for form submissions)
app.use(express.urlencoded({ extended: true }))

app.use(fileUpload({
  useTempFiles: true
}));

app.use("/api/v1/auth", authRouter)
app.use("/api/v1/document", docRouter)
app.use("/api/v1/chat", chatRouter)
app.use("/api/v1/chat-session", chatSessionRouter)
app.use("/api/v1/dashboard", dashboardRouter)

// Routes
app.get("/", (req, res) => {
  res.send("Express server is running");
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Server is healthy",
  });
});


connectDB();

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});