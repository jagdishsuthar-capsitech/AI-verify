
import { eq, desc } from "drizzle-orm";

import { db } from "../db/index.js";
import { auditLogs, applications } from "../db/schema.js";

// ==========================================
// 1. GET ALL AUDIT LOGS
// ==========================================

export const getAuditLogs = async (req, res) => {
  try {
    const logs = await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(100);

    return res.status(200).json({
      success: true,
      totalLogs: logs.length,
      logs,
    });
  } catch (error) {
    console.error("Get audit logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch audit logs",
    });
  }
};

// ==========================================
// 2. GET AUDIT LOGS FOR AN APPLICATION
// ==========================================

export const getApplicationAuditLogs = async (req, res) => {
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

    const logs = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.applicationId, applicationId))
      .orderBy(desc(auditLogs.createdAt));

    return res.status(200).json({
      success: true,
      totalLogs: logs.length,
      logs,
    });
  } catch (error) {
    console.error("Get application audit logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch application audit logs",
    });
  }
};

// ==========================================
// 3. GET AUDIT LOG BY ID
// ==========================================

export const getAuditLogById = async (req, res) => {
  try {
    const { logId } = req.params;

    const [log] = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.id, logId))
      .limit(1);

    if (!log) {
      return res.status(404).json({
        success: false,
        message: "Audit log not found",
      });
    }

    return res.status(200).json({
      success: true,
      log,
    });
  } catch (error) {
    console.error("Get audit log error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch audit log",
    });
  }
};
