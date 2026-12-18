
import { db } from "../db/index.js";
import { calculateApplicationRisk } from "../services/riskScoringService.js";
import { recordAuditLog } from "../utils/auditLogger.js";

export const calculateRisk = async (req, res) => {
  try {
    const { applicationId } = req.params;

    const result = await calculateApplicationRisk(applicationId);

    await recordAuditLog(db, {
      applicationId,
      user: req.user,
      action: "RISK_CALCULATED",
      summary: `Trust score calculated: ${result.scores.trustScore}% (${result.scores.riskTier} risk)`,
      details: result.scores,
    });

    return res.status(200).json({
      success: true,
      message: "Application risk calculated successfully",
      ...result,
    });
  } catch (error) {
    console.error("Risk calculation error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to calculate application risk",
    });
  }
};
