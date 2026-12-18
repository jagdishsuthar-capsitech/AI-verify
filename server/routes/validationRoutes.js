import express from "express";
import {
  createValidationField,
  getValidationFields,
  updateValidationField,
  deleteValidationField,
} from "../controllers/validationController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/:applicationId", protect, createValidationField);
router.get("/:applicationId", protect, getValidationFields);
router.patch("/field/:fieldId", protect, updateValidationField);
router.delete("/field/:fieldId", protect, deleteValidationField);

export default router;
