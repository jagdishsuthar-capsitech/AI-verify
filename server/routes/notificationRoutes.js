
import express from "express";

import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from "../controllers/notificationController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getNotificationPreferences);
router.patch("/", protect, updateNotificationPreferences);

export default router;
