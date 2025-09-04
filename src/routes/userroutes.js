import { Router } from "express";

import {
  getUsers, getUserById,updateUser, deleteUser,addLikedSong, removeLikedSong,registerUser} from "../controllers/userController.js";

const router = Router();


router.post("/",registerUser)
router.get("/", getUsers);
router.get("/:id", getUserById);
router.put("/:id", updateUser);
router.delete("/:id",deleteUser);

// User can manage their liked songs
router.post("/me/like", addLikedSong);
router.post("/me/unlike", removeLikedSong);

export default router;
