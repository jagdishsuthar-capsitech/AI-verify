import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { and, eq, desc } from "drizzle-orm";

import { db } from "../db/index.js";
import { applications, documents, validationFields } from "../db/schema.js";
import { recordAuditLog } from "../utils/auditLogger.js";
import { analyzeDocumentWithAI } from "../services/ocrService.js";

const uploadsDir = path.resolve("uploads");

// ==========================================
// 1. UPLOAD DOCUMENT
// ==========================================

export const uploadDocument = async (req, res) => {
  let uploadedFilePath;

  try {
    const { applicationId } = req.params;
    const { docType } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a document to upload",
      });
    }

    uploadedFilePath = req.file.path;

    if (typeof docType !== "string" || !docType.trim()) {
      await fs.unlink(uploadedFilePath);

      return res.status(400).json({
        success: false,
        message: "Document type is required",
      });
    }

    // Check application
    const [application] = await db
      .select({ id: applications.id })
      .from(applications)
      .where(eq(applications.id, applicationId))
      .limit(1);

    if (!application) {
      await fs.unlink(uploadedFilePath);

      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    // Calculate SHA-256 hash
    const fileBuffer = await fs.readFile(uploadedFilePath);

    const sha256Hash = crypto
      .createHash("sha256")
      .update(fileBuffer)
      .digest("hex");

    // Check duplicate document
    const [existingDocument] = await db
      .select({
        id: documents.id,
        fileName: documents.fileName,
        applicationId: documents.applicationId,
      })
      .from(documents)
      .where(eq(documents.sha256Hash, sha256Hash))
      .limit(1);

    if (existingDocument) {
      await fs.unlink(uploadedFilePath);

      return res.status(409).json({
        success: false,
        duplicate: true,
        message: "This document has already been uploaded.",
        existingDocument,
      });
    }

    // Save document metadata + audit log
    const newDocument = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(documents)
        .values({
          applicationId,
          fileName: req.file.originalname,
          docType: docType.trim(),
          mimeType: req.file.mimetype,
          fileSize: req.file.size,
          storagePath: req.file.filename,
          isUploaded: true,
          sha256Hash,
          authenticityScore: 0,
          status: "UPLOADED",

          metadataJson: {
            originalName: req.file.originalname,
            uploadedBy: req.user.id,
          },

          forensicSignalsJson: [],
          anomaliesJson: [],
        })
        .returning();

      await recordAuditLog(tx, {
        applicationId,
        user: req.user,
        action: "DOCUMENT_UPLOADED",
        summary: `Document ${req.file.originalname} (${docType.trim()}) uploaded`,
        details: {
          documentId: inserted.id,
          fileName: inserted.fileName,
          docType: inserted.docType,
          sha256Hash,
        },
      });

      return inserted;
    });

    return res.status(201).json({
      success: true,
      message: "Document uploaded successfully",
      document: newDocument,
    });
  } catch (error) {
    if (uploadedFilePath) {
      await fs.unlink(uploadedFilePath).catch(() => {});
    }

    console.error("Document upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to upload document",
    });
  }
};

// ==========================================
// 2. GET APPLICATION DOCUMENTS
// ==========================================

export const getApplicationDocuments = async (req, res) => {
  try {
    const { applicationId } = req.params;

    const [application] = await db
      .select({ id: applications.id })
      .from(applications)
      .where(eq(applications.id, applicationId))
      .limit(1);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    const result = await db
      .select()
      .from(documents)
      .where(eq(documents.applicationId, applicationId))
      .orderBy(desc(documents.uploadedAt));

    return res.status(200).json({
      success: true,
      totalDocuments: result.length,
      documents: result,
    });
  } catch (error) {
    console.error("Get documents error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch documents",
    });
  }
};

// ==========================================
// 3. VERIFY DOCUMENT
// ==========================================

export const verifyDocument = async (req, res) => {
  try {
    const { documentId } = req.params;

    const {
      status,
      authenticityScore,
      ocrExcerpt,
      forensicSignals,
      anomalies,
      note,
    } = req.body;

    // Validate status
    const allowedStatuses = ["VERIFIED", "REJECTED", "NEEDS_REVIEW"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be VERIFIED, REJECTED or NEEDS_REVIEW",
      });
    }

    // Validate authenticity score
    if (
      !Number.isInteger(authenticityScore) ||
      authenticityScore < 0 ||
      authenticityScore > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Authenticity score must be between 0 and 100",
      });
    }

    // Validate optional fields
    if (ocrExcerpt !== undefined && typeof ocrExcerpt !== "string") {
      return res.status(400).json({
        success: false,
        message: "OCR excerpt must be text",
      });
    }

    if (forensicSignals !== undefined && !Array.isArray(forensicSignals)) {
      return res.status(400).json({
        success: false,
        message: "Forensic signals must be an array",
      });
    }

    if (anomalies !== undefined && !Array.isArray(anomalies)) {
      return res.status(400).json({
        success: false,
        message: "Anomalies must be an array",
      });
    }

    // Transaction: update document and create audit log
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(documents)
        .where(eq(documents.id, documentId))
        .limit(1);

      if (!existing) {
        return null;
      }

      const [updated] = await tx
        .update(documents)
        .set({
          status,
          authenticityScore,

          ocrExcerpt: ocrExcerpt ?? existing.ocrExcerpt,

          forensicSignalsJson: forensicSignals ?? existing.forensicSignalsJson,

          anomaliesJson: anomalies ?? existing.anomaliesJson,

          scannedAt: new Date(),
        })
        .where(eq(documents.id, documentId))
        .returning();

      // Create audit event
      const action = `DOCUMENT_${status}`;
      const summary = `Document ${existing.fileName} was ${status.toLowerCase()}`;

      await recordAuditLog(tx, {
        applicationId: existing.applicationId,
        user: req.user,
        action,
        summary,
        details: {
          documentId,
          fileName: existing.fileName,
          previousStatus: existing.status,
          newStatus: status,
          authenticityScore,
          note: note || "",
        },
      });

      return updated;
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Document verification completed successfully",
      document: result,
    });
  } catch (error) {
    console.error("Document verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify document",
    });
  }
};

// ==========================================
// 4. AI OCR & FORENSIC ANALYSIS
// ==========================================

export const analyzeDocument = async (req, res) => {
  try {
    const { documentId } = req.params;

    const [documentRecord] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, documentId))
      .limit(1);

    if (!documentRecord) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const [applicationRecord] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, documentRecord.applicationId))
      .limit(1);

    const analysis = await analyzeDocumentWithAI({
      documentRecord,
      applicationRecord,
      uploadsDir,
    });

    const result = await db.transaction(async (tx) => {
      const [updatedDoc] = await tx
        .update(documents)
        .set({
          status: analysis.status,
          authenticityScore: analysis.authenticityScore,
          ocrExcerpt: analysis.ocrExcerpt,
          forensicSignalsJson: analysis.forensicSignals,
          anomaliesJson: analysis.anomalies,
          scannedAt: new Date(),
        })
        .where(eq(documents.id, documentId))
        .returning();

      const createdFields = [];
      for (const comp of analysis.fieldComparisons) {
        const [existingField] = await tx
          .select()
          .from(validationFields)
          .where(
            and(
              eq(validationFields.applicationId, documentRecord.applicationId),
              eq(validationFields.fieldKey, comp.fieldKey),
            ),
          )
          .limit(1);

        if (existingField) {
          const [updatedField] = await tx
            .update(validationFields)
            .set({
              documentId: documentRecord.id,
              submittedValue: comp.submittedValue,
              extractedValue: comp.extractedValue,
              confidence: comp.confidence,
              status: comp.status,
              note: comp.note,
              verifiedById: req.user.id,
              updatedAt: new Date(),
            })
            .where(eq(validationFields.id, existingField.id))
            .returning();
          createdFields.push(updatedField);
        } else {
          const [insertedField] = await tx
            .insert(validationFields)
            .values({
              applicationId: documentRecord.applicationId,
              documentId: documentRecord.id,
              fieldKey: comp.fieldKey,
              fieldLabel: comp.fieldLabel,
              category: comp.category,
              submittedValue: comp.submittedValue,
              extractedValue: comp.extractedValue,
              confidence: comp.confidence,
              status: comp.status,
              note: comp.note,
              verifiedById: req.user.id,
            })
            .returning();
          createdFields.push(insertedField);
        }
      }

      await recordAuditLog(tx, {
        applicationId: documentRecord.applicationId,
        user: req.user,
        action: "DOCUMENT_AI_ANALYZED",
        summary: `AI OCR & forensic scan completed on ${documentRecord.fileName} (Score: ${analysis.authenticityScore}%)`,
        details: {
          documentId,
          status: analysis.status,
          authenticityScore: analysis.authenticityScore,
          signalsCount: analysis.forensicSignals.length,
          anomaliesCount: analysis.anomalies.length,
          validationFieldsChecked: createdFields.length,
        },
      });

      return { updatedDoc, createdFields };
    });

    return res.status(200).json({
      success: true,
      message: "AI OCR & forensic analysis completed",
      document: result.updatedDoc,
      validationFields: result.createdFields,
    });
  } catch (error) {
    console.error("AI document analysis error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to analyze document with AI OCR",
    });
  }
};

// ==========================================
// 5. SERVE DOCUMENT FILE (AUTHENTICATED PREVIEW)
// ==========================================

export const serveDocumentFile = async (req, res) => {
  try {
    const { documentId } = req.params;

    const [documentRecord] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, documentId))
      .limit(1);

    if (!documentRecord) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const filePath = path.resolve(uploadsDir, path.basename(documentRecord.storagePath));

    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: "Stored document file is missing on server",
      });
    }

    res.setHeader("Content-Type", documentRecord.mimeType);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${encodeURIComponent(documentRecord.fileName)}"`,
    );

    return res.sendFile(filePath);
  } catch (error) {
    console.error("Serve document file error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load document file",
    });
  }
};

// ==========================================
// 6. DELETE DOCUMENT
// ==========================================

export const deleteDocument = async (req, res) => {
  try {
    const { documentId } = req.params;

    const deleted = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(documents)
        .where(eq(documents.id, documentId))
        .limit(1);

      if (!existing) {
        return null;
      }

      await tx.delete(documents).where(eq(documents.id, documentId));

      await recordAuditLog(tx, {
        applicationId: existing.applicationId,
        user: req.user,
        action: "DOCUMENT_DELETED",
        summary: `Document ${existing.fileName} was removed`,
        details: {
          documentId: existing.id,
          fileName: existing.fileName,
          docType: existing.docType,
        },
      });

      return existing;
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const filePath = path.resolve(uploadsDir, path.basename(deleted.storagePath));
    await fs.unlink(filePath).catch(() => {});

    return res.status(200).json({
      success: true,
      message: "Document deleted successfully",
    });
  } catch (error) {
    console.error("Delete document error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete document",
    });
  }
};
