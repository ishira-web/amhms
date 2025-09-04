// server.js
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import path from "path";
import connectDB from "./db/connection.js";
import councliorRoutes from './routes/councilorRoute.js'
import userRoutes from "./routes/userroutes.js";
import loginRoutes from "./routes/loginroute.js";
import moodRoutes from "./routes/moodroutes.js";
import songRoutes from "./routes/songroutes.js";

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Serve local MP3 files (e.g., "/music/<filename>.mp3")
app.use("/music", express.static(path.join(process.cwd(), "music")));

// Routes
app.use("/api/user", userRoutes);      // e.g., /api/user/...
app.use("/api/mood", moodRoutes);      // e.g., /api/mood/...
app.use("/api/music", songRoutes);     // e.g., /api/music/...
app.use("/api/login", loginRoutes);    // POST /api/login

// Health check
app.get("/", (_req, res) => res.send("Mind Relaxing API running"));

// Start server only after DB connects
const port = process.env.PORT || 5000;
try {
  await connectDB();
  app.listen(port, () => {
    console.log(`✅ Server running at http://localhost:${port}`);
  });
} catch (err) {
  console.error("❌ Failed to connect DB:", err.message);
  process.exit(1);
}
