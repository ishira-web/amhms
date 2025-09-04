// routes/counselorroutes.js
import { Router } from "express";
import { uploadAny, multerErrorHandler } from "../configs/upload.js";
import {
  getCounselors,
  getCounselorById,
  createCounselor,
  updateCounselor,
  deleteCounselor,
} from "../controllers/councilorController.js";

const router = Router();

router.get("/", getCounselors);
router.get("/:id", getCounselorById);
router.post("/", uploadAny, multerErrorHandler, createCounselor);
router.put("/:id", uploadAny, multerErrorHandler, updateCounselor);
router.delete("/:id", deleteCounselor);

export default router;
