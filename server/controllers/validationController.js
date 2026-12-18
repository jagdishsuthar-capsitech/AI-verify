
import { eq, desc } from "drizzle-orm";

import { db } from "../db/index.js";
import {
  applications,
  documents,
  validationFields,
} from "../db/schema.js";
import { recordAuditLog } from "../utils/auditLogger.js";

// ==========================================
// 1. CREATE VALIDATION FIELD
// ==========================================

export const createValidationField = async (req, res) => {
  try {
    const { applicationId } = req.params;

    const {
      documentId,
      fieldKey,
      fieldLabel,
      category,
      submittedValue,
      extractedValue,
      confidence,
      note,
    } = req.body;

    if (!fieldKey || !fieldLabel || !category) {
      return res.status(400).json({
        success: false,
        message: "Field key, label and category are required",
      });
    }

    if (
      confidence !== undefined &&
      (!Number.isFinite(confidence) ||
        confidence < 0 ||
        confidence > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Confidence must be between 0 and 100",
      });
    }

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

    if (documentId) {
      const [document] = await db
        .select({ id: documents.id })
        .from(documents)
        .where(eq(documents.id, documentId))
        .limit(1);

      if (!document) {
        return res.status(404).json({
          success: false,
          message: "Document not found",
        });
      }
    }

    const submitted = submittedValue != null ? String(submittedValue) : "";
    const extracted = extractedValue != null ? String(extractedValue) : "";

    let status = "PENDING";

    if (submitted.trim() && extracted.trim()) {
      status =
        submitted.trim().toLowerCase() === extracted.trim().toLowerCase()
          ? "MATCH"
          : "MISMATCH";
    }

    const newField = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(validationFields)
        .values({
          applicationId,
          documentId: documentId || null,
          fieldKey: fieldKey.trim(),
          fieldLabel: fieldLabel.trim(),
          category: category.trim(),
          submittedValue: submitted,
          extractedValue: extracted,
          confidence: Number.isFinite(Number(confidence))
            ? Math.round(Number(confidence))
            : 0,
          status,
          note: note ?? null,
          verifiedById: req.user.id,
        })
        .returning();

      await recordAuditLog(tx, {
        applicationId,
        user: req.user,
        action: "VALIDATION_FIELD_CREATED",
        summary: `Validation field "${fieldLabel.trim()}" added (${status})`,
        details: {
          fieldId: inserted.id,
          fieldKey: inserted.fieldKey,
          status,
        },
      });

      return inserted;
    });

    return res.status(201).json({
      success: true,
      message: "Validation field created successfully",
      validationField: newField,
    });
  } catch (error) {
    console.error("Create validation field error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create validation field",
    });
  }
};

// ==========================================
// 2. GET VALIDATION FIELDS
// ==========================================

export const getValidationFields = async (req, res) => {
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

    const fields = await db
      .select()
      .from(validationFields)
      .where(eq(validationFields.applicationId, applicationId))
      .orderBy(desc(validationFields.updatedAt));

    return res.status(200).json({
      success: true,
      totalFields: fields.length,
      validationFields: fields,
    });
  } catch (error) {
    console.error("Get validation fields error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch validation fields",
    });
  }
};

// ==========================================
// 3. UPDATE VALIDATION FIELD
// ==========================================

export const updateValidationField = async (req, res) => {
  try {
    const { fieldId } = req.params;

    const {
      submittedValue,
      extractedValue,
      confidence,
      status,
      note,
    } = req.body;

    const [existing] = await db
      .select()
      .from(validationFields)
      .where(eq(validationFields.id, fieldId))
      .limit(1);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Validation field not found",
      });
    }

    if (
      confidence !== undefined &&
      (!Number.isFinite(confidence) ||
        confidence < 0 ||
        confidence > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Confidence must be between 0 and 100",
      });
    }

    const nextSubmitted =
      submittedValue ?? existing.submittedValue;

    const nextExtracted =
      extractedValue ?? existing.extractedValue;

    const nextStatus =
      status ??
      (
        nextSubmitted != null && nextExtracted != null
          ? String(nextSubmitted).trim().toLowerCase() ===
            String(nextExtracted).trim().toLowerCase()
            ? "MATCH"
            : "MISMATCH"
          : "PENDING"
      );

    const allowedStatuses = [
      "PENDING",
      "MATCH",
      "MISMATCH",
      "VERIFIED",
      "REJECTED",
    ];

    if (!allowedStatuses.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid validation status",
      });
    }

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(validationFields)
        .set({
          submittedValue: submittedValue ?? existing.submittedValue,
          extractedValue: extractedValue ?? existing.extractedValue,
          confidence: confidence ?? existing.confidence,
          status: nextStatus,
          note: note ?? existing.note,
          verifiedById: req.user.id,
          updatedAt: new Date(),
        })
        .where(eq(validationFields.id, fieldId))
        .returning();

      await recordAuditLog(tx, {
        applicationId: existing.applicationId,
        user: req.user,
        action: `VALIDATION_${nextStatus}`,
        summary: `Validation field "${existing.fieldLabel}" marked as ${nextStatus}`,
        details: {
          fieldId,
          fieldKey: existing.fieldKey,
          previousStatus: existing.status,
          newStatus: nextStatus,
          note: note ?? existing.note,
        },
      });

      return row;
    });

    return res.status(200).json({
      success: true,
      message: "Validation field updated successfully",
      validationField: updated,
    });
  } catch (error) {
    console.error("Update validation field error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update validation field",
    });
  }
};

// ==========================================
// 4. DELETE VALIDATION FIELD
// ==========================================

export const deleteValidationField = async (req, res) => {
  try {
    const { fieldId } = req.params;

    const deleted = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(validationFields)
        .where(eq(validationFields.id, fieldId))
        .limit(1);

      if (!existing) return null;

      await tx.delete(validationFields).where(eq(validationFields.id, fieldId));

      await recordAuditLog(tx, {
        applicationId: existing.applicationId,
        user: req.user,
        action: "VALIDATION_FIELD_DELETED",
        summary: `Validation field "${existing.fieldLabel}" was removed`,
        details: { fieldId, fieldKey: existing.fieldKey },
      });

      return existing;
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Validation field not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Validation field deleted successfully",
    });
  } catch (error) {
    console.error("Delete validation field error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete validation field",
    });
  }
};
