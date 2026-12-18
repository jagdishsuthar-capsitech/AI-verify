
import express from "express";

import {
  createApplication,
  getApplications,
  getApplicationById,
  updateApplication,
  submitDecision,
  assignApplication,
  deleteApplication,
} from "../controllers/applicationController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createApplication);
router.get("/", protect, getApplications);

router.get("/:id", protect, getApplicationById);
router.put("/:id", protect, updateApplication);
router.delete("/:id", protect, deleteApplication);

router.patch("/:id/decision", protect, submitDecision);
router.patch("/:id/assign", protect, assignApplication);

export default router;
