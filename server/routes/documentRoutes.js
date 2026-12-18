import express from "express";

import {
  uploadDocument,
  getApplicationDocuments,
  verifyDocument,
  analyzeDocument,
  serveDocumentFile,
  deleteDocument,
} from "../controllers/documentController.js";

import { protect } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Serve/preview uploaded document file
router.get("/file/:documentId", protect, serveDocumentFile);

// AI OCR & forensic analysis
router.post("/analyze/:documentId", protect, analyzeDocument);

// Verify document manually
router.patch("/verify/:documentId", protect, verifyDocument);

// Delete document
router.delete("/:documentId", protect, deleteDocument);

// Upload document
router.post(
  "/:applicationId",
  protect,
  upload.single("document"),
  uploadDocument,
);

// Get application documents
router.get("/:applicationId", protect, getApplicationDocuments);

export default router;
