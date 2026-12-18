import crypto from "crypto";
import { auditLogs } from "../db/schema.js";

/**
 * Create a tamper-evident SHA-256 hashed audit log entry.
 */
export const recordAuditLog = async (
  executor,
  { applicationId = null, user = null, action, summary, details = null },
) => {
  const actorId = user?.id || null;
  const actorName = user?.name || "System";
  const actorRole = user?.role || "SYSTEM";

  const payload = {
    applicationId,
    actorId,
    action,
    summary,
    details,
    createdAt: new Date().toISOString(),
  };

  const eventHash = crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");

  const [entry] = await executor
    .insert(auditLogs)
    .values({
      applicationId,
      actorId,
      actorName,
      actorRole,
      action,
      summary,
      detailsJson: details,
      eventHash,
    })
    .returning();

  return entry;
};
