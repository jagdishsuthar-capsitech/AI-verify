import express from "express";

import {
  createComplianceRule,
  getComplianceRules,
  updateComplianceRule,
  deleteComplianceRule,
  seedComplianceRules,
  createComplianceCheck,
  getApplicationComplianceChecks,
  updateComplianceCheck,
  evaluateApplicationCompliance,
} from "../controllers/complianceController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// ==========================================
// 1. COMPLIANCE RULES
// ==========================================

// Create a compliance rule
router.post("/rules", protect, createComplianceRule);

// Seed default compliance rules
router.post("/rules/seed", protect, seedComplianceRules);

// Get all compliance rules
router.get("/rules", protect, getComplianceRules);

// Update a compliance rule
router.patch("/rules/:ruleId", protect, updateComplianceRule);

// Delete a compliance rule
router.delete("/rules/:ruleId", protect, deleteComplianceRule);

// ==========================================
// 2. AUTOMATIC COMPLIANCE EVALUATION
// ==========================================

// Automatically evaluate all active rules for an application
router.post("/:applicationId/evaluate", protect, evaluateApplicationCompliance);

// ==========================================
// 3. APPLICATION COMPLIANCE CHECKS
// ==========================================

// Create a manual compliance check
router.post("/:applicationId/checks", protect, createComplianceCheck);

// Get all compliance checks for an application
router.get("/:applicationId/checks", protect, getApplicationComplianceChecks);

// ==========================================
// 4. UPDATE COMPLIANCE CHECK
// ==========================================

router.patch("/checks/:checkId", protect, updateComplianceCheck);

export default router;
