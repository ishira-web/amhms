// routes/songs.routes.js
import { Router } from "express";
import { uploadSongFields, multerErrorHandler } from "../configs/upload.js";
import {
  getSongs,
  getSongById,
  createSong,
  updateSong,
  deleteSong,
  getSongsByMood,
} from "../controllers/songController.js";

const router = Router();

// Public
router.get("/", getSongs);
router.get("/:id", getSongById);

// Admin / protected (wrap with your auth middleware if needed)
// Use upload middleware for both create & update
router.post("/", uploadSongFields, multerErrorHandler, createSong);
router.put("/:id", uploadSongFields, multerErrorHandler, updateSong);
router.delete("/:id", deleteSong);
router.get("/mood/:moodId", getSongsByMood);

// or query style: /by-mood?mood=<id> OR /by-mood?moodName=Calm
router.get("/by-mood", getSongsByMood);

export default router;
