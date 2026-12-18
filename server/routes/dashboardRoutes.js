import express from "express";

import {
  getDashboardStats,
  getDashboardAnalytics,
} from "../controllers/dashboardController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/stats", protect, getDashboardStats);

router.get("/analytics", protect, getDashboardAnalytics);

export default router;
