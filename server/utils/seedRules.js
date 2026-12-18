import { count } from "drizzle-orm";
import { db } from "../db/index.js";
import { complianceRules } from "../db/schema.js";

export const DEFAULT_COMPLIANCE_RULES = [
  {
    code: "KYC-DOC-001",
    framework: "KYC",
    title: "All Submitted Documents Verified",
    description:
      "Ensures every uploaded identity, registration, or address document has been verified without rejections.",
    severity: "HIGH",
    checkType: "DOCUMENT_VERIFICATION",
    threshold: 100,
    isActive: true,
  },
  {
    code: "AML-VAL-002",
    framework: "AML",
    title: "Cross-Field Validation Accuracy",
    description:
      "Verifies that extracted document fields match applicant-submitted data at or above the 80% threshold.",
    severity: "HIGH",
    checkType: "VALIDATION_SCORE",
    threshold: 80,
    isActive: true,
  },
  {
    code: "FATF-AUTH-003",
    framework: "FATF",
    title: "Document Forensic Authenticity Threshold",
    description:
      "Requires the average forensic authenticity score of reviewed documents to meet at least 75%.",
    severity: "CRITICAL",
    checkType: "AUTHENTICITY_SCORE",
    threshold: 75,
    isActive: true,
  },
  {
    code: "GDPR-CON-004",
    framework: "GDPR",
    title: "Explicit GDPR Data Processing Consent",
    description:
      "Confirms the applicant has recorded explicit consent for automated identity and compliance verification.",
    severity: "MEDIUM",
    checkType: "COMPLIANCE_CONSENT",
    threshold: 100,
    isActive: true,
  },
];

/**
 * Seed default compliance rules if none exist in the database.
 */
export const ensureDefaultComplianceRules = async () => {
  const [{ total }] = await db
    .select({ total: count() })
    .from(complianceRules);

  if (Number(total) > 0) {
    return [];
  }

  const inserted = await db
    .insert(complianceRules)
    .values(DEFAULT_COMPLIANCE_RULES)
    .onConflictDoNothing()
    .returning();

  return inserted;
};
