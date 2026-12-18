
import express from "express";

import {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
  listUsers,
  deleteProfile,
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", getMe);
router.get("/users", protect, listUsers);

router.patch("/profile", protect, updateProfile);
router.delete("/profile", protect, deleteProfile);
router.patch("/change-password", protect, changePassword);

export default router;
