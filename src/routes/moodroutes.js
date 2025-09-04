import { Router } from "express";
import {
  getMoods,
  getMoodById,
  createMood,
  updateMood,
  deleteMood
} from "../controllers/moodController.js";


const router = Router();

// Public: view moods
router.get("/", getMoods);
router.get("/:id", getMoodById);

// Admin-only: manage moods
router.post("/",createMood);
router.put("/:id",updateMood);
router.delete("/:id",deleteMood);

export default router;
