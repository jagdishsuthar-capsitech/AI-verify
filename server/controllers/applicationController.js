
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import {
  and,
  or,
  eq,
  ilike,
  desc,
  count,
} from "drizzle-orm";

import { db } from "../db/index.js";
import { applications, documents } from "../db/schema.js";
import { recordAuditLog } from "../utils/auditLogger.js";

// Create application
export const createApplication = async (req, res) => {
  try {
    const {
      applicantName,
      applicantType,
      email,
      phone,
      website,
      jurisdiction,
      countryName,
      registrationNumber,
      industry,
      declaredAmountUsd,
      beneficialOwner,
      dateOfBirthOrInc,
      documentExpiry,
      address,
      gdprConsent,
      regulatoryFrameworks,
    } = req.body;

    // Validate required fields
    const requiredFields = {
      applicantName,
      applicantType,
      email,
      jurisdiction,
      countryName,
      registrationNumber,
      industry,
      regulatoryFrameworks,
    };

    for (const [field, value] of Object.entries(requiredFields)) {
      if (
        value === undefined ||
        value === null ||
        (typeof value === "string" && !value.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: `${field} is required`,
        });
      }
    }

    if (
      typeof regulatoryFrameworks !== "object" ||
      regulatoryFrameworks === null
    ) {
      return res.status(400).json({
        success: false,
        message: "regulatoryFrameworks must be a valid JSON object or array",
      });
    }

    const parsedAmount =
      declaredAmountUsd !== undefined && declaredAmountUsd !== ""
        ? Number(declaredAmountUsd)
        : 0;

    if (!Number.isInteger(parsedAmount) || parsedAmount < 0) {
      return res.status(400).json({
        success: false,
        message: "declaredAmountUsd must be a non-negative integer",
      });
    }

    const caseNumber = `VL-${Date.now()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const newApplication = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(applications)
        .values({
          caseNumber,
          applicantName: applicantName.trim(),
          applicantType: applicantType.trim(),
          email: email.trim().toLowerCase(),
          phone: phone?.trim() || null,
          website: website?.trim() || null,
          jurisdiction: jurisdiction.trim(),
          countryName: countryName.trim(),
          registrationNumber: registrationNumber.trim(),
          industry: industry.trim(),
          declaredAmountUsd: parsedAmount,
          beneficialOwner: beneficialOwner?.trim() || null,
          dateOfBirthOrInc: dateOfBirthOrInc?.trim() || null,
          documentExpiry: documentExpiry?.trim() || null,
          address: address?.trim() || null,
          gdprConsent: gdprConsent ?? true,
          regulatoryFrameworks,
          assignedToId: req.user.id,
        })
        .returning();

      await recordAuditLog(tx, {
        applicationId: created.id,
        user: req.user,
        action: "APPLICATION_CREATED",
        summary: `Application ${created.caseNumber} was created for ${created.applicantName}`,
        details: {
          applicantType: created.applicantType,
          jurisdiction: created.jurisdiction,
          regulatoryFrameworks: created.regulatoryFrameworks,
        },
      });

      return created;
    });

    return res.status(201).json({
      success: true,
      message: "Application created successfully",
      application: newApplication,
    });
  } catch (error) {
    console.error("Create application error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create application",
    });
  }
};

// Get all applications with search and filters
export const getApplications = async (req, res) => {
  try {
    const {
      search,
      status,
      riskTier,
      page = "1",
      limit = "10",
    } = req.query;

    const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number.parseInt(limit, 10) || 10)
    );

    const conditions = [];

    if (status) {
      conditions.push(eq(applications.status, status));
    }

    if (riskTier) {
      conditions.push(eq(applications.riskTier, riskTier));
    }

    if (search?.trim()) {
      const searchTerm = `%${search.trim()}%`;

      conditions.push(
        or(
          ilike(applications.applicantName, searchTerm),
          ilike(applications.caseNumber, searchTerm),
          ilike(applications.email, searchTerm)
        )
      );
    }

    const whereCondition =
      conditions.length > 0 ? and(...conditions) : undefined;

    const [totalResult] = await db
      .select({ total: count() })
      .from(applications)
      .where(whereCondition);

    const result = await db
      .select()
      .from(applications)
      .where(whereCondition)
      .orderBy(desc(applications.submittedAt))
      .limit(pageSize)
      .offset((pageNumber - 1) * pageSize);

    return res.status(200).json({
      success: true,
      applications: result,
      pagination: {
        total: totalResult.total,
        page: pageNumber,
        limit: pageSize,
        totalPages: Math.ceil(totalResult.total / pageSize),
      },
    });
  } catch (error) {
    console.error("Get applications error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch applications",
    });
  }
};

// Get application by ID
export const getApplicationById = async (req, res) => {
  try {
    const { id } = req.params;

    const [application] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, id))
      .limit(1);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    return res.status(200).json({
      success: true,
      application,
    });
  } catch (error) {
    console.error("Get application error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch application",
    });
  }
};



const createAuditLog = async (tx, req, applicationId, action, summary, details) => {
  await recordAuditLog(tx, {
    applicationId,
    user: req.user,
    action,
    summary,
    details,
  });
};

// Update application details
export const updateApplication = async (req, res) => {
  try {
    const { id } = req.params;

    const allowedFields = [
      "applicantName",
      "applicantType",
      "email",
      "phone",
      "website",
      "jurisdiction",
      "countryName",
      "registrationNumber",
      "industry",
      "declaredAmountUsd",
      "beneficialOwner",
      "dateOfBirthOrInc",
      "documentExpiry",
      "address",
      "gdprConsent",
      "regulatoryFrameworks",
      "assignedToId",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.hasOwn(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    if (updates.email !== undefined) {
      if (
        typeof updates.email !== "string" ||
        !updates.email.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid email",
        });
      }

      updates.email = updates.email.trim().toLowerCase();
    }

    if (updates.declaredAmountUsd !== undefined) {
      const parsedUpdateAmount = Number(updates.declaredAmountUsd);
      if (!Number.isInteger(parsedUpdateAmount) || parsedUpdateAmount < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid declared amount",
        });
      }
      updates.declaredAmountUsd = parsedUpdateAmount;
    }

    updates.updatedAt = new Date();

    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(applications)
        .where(eq(applications.id, id))
        .limit(1);

      if (!existing) return null;

      const [updated] = await tx
        .update(applications)
        .set(updates)
        .where(eq(applications.id, id))
        .returning();

      await createAuditLog(
        tx,
        req,
        id,
        "APPLICATION_UPDATED",
        `Application ${existing.caseNumber} was updated`,
        { updatedFields: Object.keys(updates) }
      );

      return updated;
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Application updated successfully",
      application: result,
    });
  } catch (error) {
    console.error("Update application error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update application",
    });
  }
};

// Approve or reject application
export const submitDecision = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, decisionRationale } = req.body;

    if (!["APPROVED", "REJECTED", "PENDING_REVIEW"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be APPROVED, REJECTED, or PENDING_REVIEW",
      });
    }

    if (
      typeof decisionRationale !== "string" ||
      !decisionRationale.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Decision rationale is required",
      });
    }

    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(applications)
        .where(eq(applications.id, id))
        .limit(1);

      if (!existing) return null;

      const now = new Date();

      const [updated] = await tx
        .update(applications)
        .set({
          status,
          decisionRationale: decisionRationale.trim(),
          decidedAt: now,
          decidedById: req.user.id,
          updatedAt: now,
          turnaroundMinutes: Math.max(
            0,
            Math.floor(
              (now.getTime() - new Date(existing.submittedAt).getTime()) /
                60000
            )
          ),
        })
        .where(eq(applications.id, id))
        .returning();

      await createAuditLog(
        tx,
        req,
        id,
        `APPLICATION_${status}`,
        `Application ${existing.caseNumber} was ${status.toLowerCase()}`,
        {
          previousStatus: existing.status,
          newStatus: status,
          decisionRationale: decisionRationale.trim(),
        }
      );

      return updated;
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Application ${status.toLowerCase()} successfully`,
      application: result,
    });
  } catch (error) {
    console.error("Application decision error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit application decision",
    });
  }
};

// Assign application to a reviewer
export const assignApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const { assignedToId } = req.body;

    if (!assignedToId) {
      return res.status(400).json({
        success: false,
        message: "assignedToId is required",
      });
    }

    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(applications)
        .where(eq(applications.id, id))
        .limit(1);

      if (!existing) return null;

      const [updated] = await tx
        .update(applications)
        .set({
          assignedToId,
          updatedAt: new Date(),
        })
        .where(eq(applications.id, id))
        .returning();

      await createAuditLog(
        tx,
        req,
        id,
        "APPLICATION_ASSIGNED",
        `Application ${existing.caseNumber} was assigned`,
        {
          previousAssignee: existing.assignedToId,
          newAssignee: assignedToId,
        }
      );

      return updated;
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Application assigned successfully",
      application: result,
    });
  } catch (error) {
    console.error("Assignment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to assign application",
    });
  }
};

// Delete application and associated uploaded documents
export const deleteApplication = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedData = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(applications)
        .where(eq(applications.id, id))
        .limit(1);

      if (!existing) {
        return null;
      }

      const appDocuments = await tx
        .select({ storagePath: documents.storagePath })
        .from(documents)
        .where(eq(documents.applicationId, id));

      await tx.delete(applications).where(eq(applications.id, id));

      await recordAuditLog(tx, {
        applicationId: null,
        user: req.user,
        action: "APPLICATION_DELETED",
        summary: `Application ${existing.caseNumber} (${existing.applicantName}) was permanently deleted`,
        details: {
          deletedApplicationId: existing.id,
          caseNumber: existing.caseNumber,
          applicantName: existing.applicantName,
          removedDocuments: appDocuments.length,
        },
      });

      return { existing, appDocuments };
    });

    if (!deletedData) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    const uploadsDir = path.resolve("uploads");
    await Promise.all(
      deletedData.appDocuments.map((doc) =>
        fs
          .unlink(path.resolve(uploadsDir, path.basename(doc.storagePath)))
          .catch(() => {}),
      ),
    );

    return res.status(200).json({
      success: true,
      message: "Application deleted successfully",
    });
  } catch (error) {
    console.error("Delete application error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete application",
    });
  }
};
