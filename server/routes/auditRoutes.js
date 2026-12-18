
import express from "express";

import {
  getAuditLogs,
  getApplicationAuditLogs,
  getAuditLogById,
} from "../controllers/auditController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getAuditLogs);

router.get(
  "/application/:applicationId",
  protect,
  getApplicationAuditLogs
);

router.get("/:logId", protect, getAuditLogById);

export default router;
