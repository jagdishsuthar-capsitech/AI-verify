
import { eq, desc, and } from "drizzle-orm";

import { db } from "../db/index.js";
import {
  applications,
  complianceRules,
  complianceChecks,
  documents,
  validationFields,
} from "../db/schema.js";
import { recordAuditLog } from "../utils/auditLogger.js";
import { ensureDefaultComplianceRules } from "../utils/seedRules.js";

// ==========================================
// 1. CREATE COMPLIANCE RULE
// ==========================================

export const createComplianceRule = async (req, res) => {
  try {
    const {
      code,
      framework,
      title,
      description,
      severity,
      checkType,
      threshold,
    } = req.body;

    if (!code || !framework || !title || !checkType) {
      return res.status(400).json({
        success: false,
        message: "Code, framework, title and checkType are required",
      });
    }

    const [existingRule] = await db
      .select({ id: complianceRules.id })
      .from(complianceRules)
      .where(eq(complianceRules.code, code))
      .limit(1);

    if (existingRule) {
      return res.status(409).json({
        success: false,
        message: "A rule with this code already exists",
      });
    }

    const parsedThreshold =
      threshold !== undefined && threshold !== ""
        ? Number(threshold)
        : 80;

    if (
      !Number.isInteger(parsedThreshold) ||
      parsedThreshold < 0 ||
      parsedThreshold > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Threshold must be an integer between 0 and 100",
      });
    }

    const [rule] = await db
      .insert(complianceRules)
      .values({
        code: code.trim().toUpperCase(),
        framework: framework.trim().toUpperCase(),
        title: title.trim(),
        description: description?.trim() || title.trim(),
        severity: severity || "MEDIUM",
        checkType: checkType.trim(),
        threshold: parsedThreshold,
        isActive: true,
      })
      .returning();

    return res.status(201).json({
      success: true,
      message: "Compliance rule created successfully",
      rule,
    });
  } catch (error) {
    console.error("Create compliance rule error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create compliance rule",
    });
  }
};

// ==========================================
// 2. GET ALL COMPLIANCE RULES
// ==========================================

export const getComplianceRules = async (req, res) => {
  try {
    const rules = await db
      .select()
      .from(complianceRules)
      .orderBy(desc(complianceRules.createdAt));

    return res.status(200).json({
      success: true,
      totalRules: rules.length,
      rules,
    });
  } catch (error) {
    console.error("Get compliance rules error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch compliance rules",
    });
  }
};

export const updateComplianceRule = async (req, res) => {
  try {
    const { ruleId } = req.params;
    const { title, description, severity, threshold, isActive } = req.body;

    const [existing] = await db
      .select()
      .from(complianceRules)
      .where(eq(complianceRules.id, ruleId))
      .limit(1);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Compliance rule not found",
      });
    }

    const updates = { updatedAt: new Date() };
    if (title !== undefined) updates.title = String(title).trim();
    if (description !== undefined) updates.description = String(description).trim();
    if (severity !== undefined) updates.severity = severity;
    if (threshold !== undefined) {
      const parsed = Number(threshold);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100) {
        return res.status(400).json({
          success: false,
          message: "Threshold must be between 0 and 100",
        });
      }
      updates.threshold = parsed;
    }
    if (isActive !== undefined) updates.isActive = Boolean(isActive);

    const [updated] = await db
      .update(complianceRules)
      .set(updates)
      .where(eq(complianceRules.id, ruleId))
      .returning();

    return res.status(200).json({
      success: true,
      message: "Compliance rule updated successfully",
      rule: updated,
    });
  } catch (error) {
    console.error("Update compliance rule error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update compliance rule",
    });
  }
};

export const seedComplianceRules = async (req, res) => {
  try {
    const inserted = await ensureDefaultComplianceRules();
    const rules = await db
      .select()
      .from(complianceRules)
      .orderBy(desc(complianceRules.createdAt));

    return res.status(200).json({
      success: true,
      message:
        inserted.length > 0
          ? `Seeded ${inserted.length} default compliance rules`
          : "Compliance rules already exist",
      rules,
    });
  } catch (error) {
    console.error("Seed compliance rules error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to seed compliance rules",
    });
  }
};

export const deleteComplianceRule = async (req, res) => {
  try {
    const { ruleId } = req.params;

    const deletedRule = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(complianceRules)
        .where(eq(complianceRules.id, ruleId))
        .limit(1);

      if (!existing) {
        return null;
      }

      await tx.delete(complianceRules).where(eq(complianceRules.id, ruleId));

      await recordAuditLog(tx, {
        applicationId: null,
        user: req.user,
        action: "COMPLIANCE_RULE_DELETED",
        summary: `Compliance rule ${existing.code} (${existing.title}) was deleted`,
        details: {
          ruleId: existing.id,
          code: existing.code,
          framework: existing.framework,
        },
      });

      return existing;
    });

    if (!deletedRule) {
      return res.status(404).json({
        success: false,
        message: "Compliance rule not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Compliance rule deleted successfully",
    });
  } catch (error) {
    console.error("Delete compliance rule error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete compliance rule",
    });
  }
};

// ==========================================
// 3. CREATE COMPLIANCE CHECK
// ==========================================

export const createComplianceCheck = async (req, res) => {
  try {
    const { applicationId } = req.params;

    const { ruleId, status, evidence } = req.body;

    const allowedStatuses = [
      "PASS",
      "FAIL",
      "WARNING",
      "NOT_APPLICABLE",
      "PENDING",
    ];

    if (!ruleId || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Valid ruleId and status are required",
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

    const [rule] = await db
      .select()
      .from(complianceRules)
      .where(
        and(
          eq(complianceRules.id, ruleId),
          eq(complianceRules.isActive, true)
        )
      )
      .limit(1);

    if (!rule) {
      return res.status(404).json({
        success: false,
        message: "Active compliance rule not found",
      });
    }

    const check = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(complianceChecks)
        .values({
          applicationId,
          ruleId,
          status,
          evidence: evidence?.trim() || "Manual compliance assessment recorded",
          evaluatedAt: new Date(),
        })
        .returning();

      await recordAuditLog(tx, {
        applicationId,
        user: req.user,
        action: `COMPLIANCE_CHECK_${status}`,
        summary: `Manual compliance check for ${rule.code} marked ${status}`,
        details: {
          checkId: inserted.id,
          ruleCode: rule.code,
          status,
          evidence: inserted.evidence,
        },
      });

      return inserted;
    });

    return res.status(201).json({
      success: true,
      message: "Compliance check created successfully",
      check,
    });
  } catch (error) {
    console.error("Create compliance check error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create compliance check",
    });
  }
};

// ==========================================
// 4. GET APPLICATION COMPLIANCE CHECKS
// ==========================================

export const getApplicationComplianceChecks = async (req, res) => {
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

    const checks = await db
      .select({
        id: complianceChecks.id,
        applicationId: complianceChecks.applicationId,
        ruleId: complianceChecks.ruleId,
        status: complianceChecks.status,
        evidence: complianceChecks.evidence,
        overrideReason: complianceChecks.overrideReason,
        evaluatedAt: complianceChecks.evaluatedAt,
        ruleCode: complianceRules.code,
        ruleTitle: complianceRules.title,
        title: complianceRules.title,
        framework: complianceRules.framework,
        severity: complianceRules.severity,
        checkType: complianceRules.checkType,
      })
      .from(complianceChecks)
      .leftJoin(
        complianceRules,
        eq(complianceChecks.ruleId, complianceRules.id)
      )
      .where(eq(complianceChecks.applicationId, applicationId))
      .orderBy(desc(complianceChecks.evaluatedAt));

    return res.status(200).json({
      success: true,
      totalChecks: checks.length,
      checks,
    });
  } catch (error) {
    console.error("Get compliance checks error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch compliance checks",
    });
  }
};

// ==========================================
// 5. UPDATE COMPLIANCE CHECK
// ==========================================

export const updateComplianceCheck = async (req, res) => {
  try {
    const { checkId } = req.params;

    const { status, evidence, overrideReason } = req.body;

    const allowedStatuses = [
      "PASS",
      "FAIL",
      "WARNING",
      "NOT_APPLICABLE",
      "PENDING",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid compliance check status",
      });
    }

    const [existing] = await db
      .select()
      .from(complianceChecks)
      .where(eq(complianceChecks.id, checkId))
      .limit(1);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Compliance check not found",
      });
    }

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(complianceChecks)
        .set({
          status,
          evidence: evidence ?? existing.evidence,
          overrideReason: overrideReason ?? existing.overrideReason,
          overriddenById: overrideReason ? req.user.id : existing.overriddenById,
          evaluatedAt: new Date(),
        })
        .where(eq(complianceChecks.id, checkId))
        .returning();

      await recordAuditLog(tx, {
        applicationId: existing.applicationId,
        user: req.user,
        action: `COMPLIANCE_OVERRIDE_${status}`,
        summary: `Compliance check updated to ${status}`,
        details: {
          checkId,
          previousStatus: existing.status,
          newStatus: status,
          overrideReason: overrideReason || null,
        },
      });

      return row;
    });

    return res.status(200).json({
      success: true,
      message: "Compliance check updated successfully",
      check: updated,
    });
  } catch (error) {
    console.error("Update compliance check error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update compliance check",
    });
  }
};

// ==========================================
// 6. AUTOMATIC COMPLIANCE EVALUATION
// ==========================================

export const evaluateApplicationCompliance = async (req, res) => {
  try {
    const { applicationId } = req.params;

    const [application] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, applicationId))
      .limit(1);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    await ensureDefaultComplianceRules();

    const rules = await db
      .select()
      .from(complianceRules)
      .where(eq(complianceRules.isActive, true));

    if (rules.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No active compliance rules found",
      });
    }

    const applicationDocuments = await db
      .select()
      .from(documents)
      .where(eq(documents.applicationId, applicationId));

    const fields = await db
      .select()
      .from(validationFields)
      .where(eq(validationFields.applicationId, applicationId));

    const results = [];

    for (const rule of rules) {
      let status = "WARNING";
      let evidence = "Rule type is not supported by the evaluator.";

      switch (rule.checkType) {
        case "DOCUMENT_VERIFICATION": {
          const verifiedDocuments = applicationDocuments.filter(
            (doc) => doc.status === "VERIFIED"
          );

          const rejectedDocuments = applicationDocuments.filter(
            (doc) => doc.status === "REJECTED"
          );

          if (applicationDocuments.length === 0) {
            status = "WARNING";
            evidence = "No documents have been uploaded.";
          } else if (rejectedDocuments.length > 0) {
            status = "FAIL";
            evidence = `${rejectedDocuments.length} document(s) rejected.`;
          } else if (
            verifiedDocuments.length === applicationDocuments.length
          ) {
            status = "PASS";
            evidence = "All uploaded documents are verified.";
          } else {
            status = "WARNING";
            evidence = "Some uploaded documents are still awaiting verification.";
          }

          break;
        }

        case "VALIDATION_SCORE": {
          const completedFields = fields.filter((field) =>
            ["MATCH", "VERIFIED", "MISMATCH", "REJECTED"].includes(
              field.status
            )
          );

          if (completedFields.length === 0) {
            status = "WARNING";
            evidence = "No completed validation fields are available.";
          } else {
            const matchingFields = completedFields.filter((field) =>
              ["MATCH", "VERIFIED"].includes(field.status)
            ).length;

            const score = Math.round(
              (matchingFields / completedFields.length) * 100
            );

            status = score >= rule.threshold ? "PASS" : "FAIL";

            evidence = `Validation score is ${score}%. Required threshold: ${rule.threshold}%.`;
          }

          break;
        }

        case "AUTHENTICITY_SCORE": {
          const reviewedDocuments = applicationDocuments.filter((doc) =>
            ["VERIFIED", "REJECTED", "NEEDS_REVIEW"].includes(doc.status)
          );

          if (reviewedDocuments.length === 0) {
            status = "WARNING";
            evidence = "No reviewed documents are available.";
          } else {
            const score = Math.round(
              reviewedDocuments.reduce(
                (total, doc) => total + doc.authenticityScore,
                0
              ) / reviewedDocuments.length
            );

            status = score >= rule.threshold ? "PASS" : "FAIL";

            evidence = `Average document authenticity score is ${score}%. Required threshold: ${rule.threshold}%.`;
          }

          break;
        }

        case "COMPLIANCE_CONSENT": {
          status = application.gdprConsent ? "PASS" : "FAIL";

          evidence = application.gdprConsent
            ? "GDPR consent is recorded."
            : "GDPR consent is not recorded.";

          break;
        }

        default: {
          status = "WARNING";
          evidence = `Unsupported check type: ${rule.checkType}`;
        }
      }

      const [existingCheck] = await db
        .select()
        .from(complianceChecks)
        .where(
          and(
            eq(complianceChecks.applicationId, applicationId),
            eq(complianceChecks.ruleId, rule.id)
          )
        )
        .limit(1);

      let check;

      if (existingCheck) {
        [check] = await db
          .update(complianceChecks)
          .set({
            status,
            evidence,
            evaluatedAt: new Date(),
            overrideReason: null,
            overriddenById: null,
          })
          .where(eq(complianceChecks.id, existingCheck.id))
          .returning();
      } else {
        [check] = await db
          .insert(complianceChecks)
          .values({
            applicationId,
            ruleId: rule.id,
            status,
            evidence,
            evaluatedAt: new Date(),
          })
          .returning();
      }

      results.push({
        ruleCode: rule.code,
        ruleTitle: rule.title,
        checkType: rule.checkType,
        severity: rule.severity,
        status: check.status,
        evidence: check.evidence,
      });
    }

    await recordAuditLog(db, {
      applicationId,
      user: req.user,
      action: "COMPLIANCE_AUTO_EVALUATED",
      summary: `Automatically evaluated ${results.length} compliance rules.`,
      details: { results },
    });

    return res.status(200).json({
      success: true,
      message: "Compliance evaluation completed successfully",
      totalRules: results.length,
      passed: results.filter((item) => item.status === "PASS").length,
      failed: results.filter((item) => item.status === "FAIL").length,
      warnings: results.filter((item) => item.status === "WARNING").length,
      results,
    });
  } catch (error) {
    console.error("Automatic compliance evaluation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to evaluate application compliance",
    });
  }
};
