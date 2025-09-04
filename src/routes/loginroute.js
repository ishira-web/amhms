import { Router } from "express";
import { login } from "../middleware/authController.js";

const router = Router();

// Single login route for both Admin and User
router.post("/", login);

export default router;
