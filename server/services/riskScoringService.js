import { eq } from "drizzle-orm";

import { db } from "../db/index.js";
import {
  applications,
  documents,
  validationFields,
  complianceChecks,
} from "../db/schema.js";

// ==========================================
// 1. DOCUMENT AUTHENTICITY SCORE
// ==========================================

const calculateDocumentScore = (documentList) => {
  // Only reviewed documents are considered
  const reviewedDocuments = documentList.filter((document) =>
    ["VERIFIED", "REJECTED", "NEEDS_REVIEW"].includes(document.status),
  );

  if (reviewedDocuments.length === 0) {
    return null;
  }

  const scores = reviewedDocuments.map((document) => {
    if (document.status === "REJECTED") {
      return 0;
    }

    return Math.max(0, Math.min(100, Number(document.authenticityScore ?? 0)));
  });

  return Math.round(
    scores.reduce((total, score) => total + score, 0) / scores.length,
  );
};

// ==========================================
// 2. VALIDATION SCORE
// ==========================================

const calculateValidationScore = (fields) => {
  // Ignore fields that are still pending
  const completedFields = fields.filter((field) =>
    ["MATCH", "VERIFIED", "MISMATCH", "REJECTED"].includes(field.status),
  );

  if (completedFields.length === 0) {
    return null;
  }

  const scores = completedFields.map((field) => {
    switch (field.status) {
      case "MATCH":
      case "VERIFIED":
        return 100;

      case "MISMATCH":
      case "REJECTED":
        return 0;

      default:
        return 50;
    }
  });

  return Math.round(
    scores.reduce((total, score) => total + score, 0) / scores.length,
  );
};

// ==========================================
// 3. COMPLIANCE SCORE
// ==========================================

const calculateComplianceScore = (checks) => {
  const completedChecks = checks.filter((check) =>
    ["PASS", "FAIL", "WARNING"].includes(check.status),
  );

  if (completedChecks.length === 0) {
    return null;
  }

  const scores = completedChecks.map((check) => {
    switch (check.status) {
      case "PASS":
        return 100;

      case "FAIL":
        return 0;

      case "WARNING":
        return 50;

      default:
        return 50;
    }
  });

  return Math.round(
    scores.reduce((total, score) => total + score, 0) / scores.length,
  );
};

// ==========================================
// 4. OVERALL TRUST SCORE
// ==========================================

const calculateTrustScore = (scores) => {
  const availableScores = [
    {
      value: scores.authenticityScore,
      weight: 35,
    },
    {
      value: scores.validationScore,
      weight: 35,
    },
    {
      value: scores.complianceScore,
      weight: 30,
    },
  ].filter((item) => item.value !== null);

  if (availableScores.length === 0) {
    return null;
  }

  const totalWeight = availableScores.reduce(
    (total, item) => total + item.weight,
    0,
  );

  const weightedScore = availableScores.reduce(
    (total, item) => total + item.value * item.weight,
    0,
  );

  return Math.round(weightedScore / totalWeight);
};

// ==========================================
// 5. RISK TIER
// ==========================================

const calculateRiskTier = (trustScore) => {
  if (trustScore >= 80) {
    return "LOW";
  }

  if (trustScore >= 60) {
    return "MEDIUM";
  }

  return "HIGH";
};

// ==========================================
// 6. MAIN RISK CALCULATION
// ==========================================

export const calculateApplicationRisk = async (applicationId) => {
  console.log("========== RISK FUNCTION STARTED ==========");
  console.log("Application ID:", applicationId);

  // Check application
  const [application] = await db
    .select({
      id: applications.id,
    })
    .from(applications)
    .where(eq(applications.id, applicationId))
    .limit(1);

  if (!application) {
    const error = new Error("Application not found");
    error.statusCode = 404;
    throw error;
  }

  // Fetch documents
  const documentList = await db
    .select()
    .from(documents)
    .where(eq(documents.applicationId, applicationId));

  // Fetch validation fields
  const fields = await db
    .select()
    .from(validationFields)
    .where(eq(validationFields.applicationId, applicationId));

  // Fetch compliance checks
  const checks = await db
    .select()
    .from(complianceChecks)
    .where(eq(complianceChecks.applicationId, applicationId));

  // Calculate individual scores
  const authenticityScore = calculateDocumentScore(documentList);
  const validationScore = calculateValidationScore(fields);
  const complianceScore = calculateComplianceScore(checks);

  // Calculate trust score
  const trustScore = calculateTrustScore({
    authenticityScore,
    validationScore,
    complianceScore,
  });

  // DEBUGGING INFORMATION
  console.log("========== RISK DEBUG DATA ==========");

  console.log(
    "Documents:",
    documentList.map((doc) => ({
      id: doc.id,
      status: doc.status,
      authenticityScore: doc.authenticityScore,
    })),
  );

  console.log(
    "Validation Fields:",
    fields.map((field) => ({
      id: field.id,
      status: field.status,
    })),
  );

  console.log(
    "Compliance Checks:",
    checks.map((check) => ({
      id: check.id,
      status: check.status,
    })),
  );

  console.log("Calculated Scores:", {
    authenticityScore,
    validationScore,
    complianceScore,
    trustScore,
  });

  // Stop if no completed assessment data exists
  if (trustScore === null) {
    const error = new Error(
      "Not enough verified document, validation, or compliance data to calculate risk. Please verify a document or complete validation/compliance checks first.",
    );

    error.statusCode = 422;
    throw error;
  }

  // Calculate risk tier
  const riskTier = calculateRiskTier(trustScore);

  // Database columns are NOT NULL.
  // Store zero for unavailable categories, but do not
  // use these placeholder zeros in trust score calculation.
  const [updatedApplication] = await db
    .update(applications)
    .set({
      authenticityScore: authenticityScore ?? 0,
      validationScore: validationScore ?? 0,
      complianceScore: complianceScore ?? 0,
      trustScore,
      riskTier,
      updatedAt: new Date(),
    })
    .where(eq(applications.id, applicationId))
    .returning();

  console.log("========== RISK CALCULATION SUCCESS ==========");
  console.log({
    trustScore,
    riskTier,
  });

  // Return results
  return {
    application: updatedApplication,

    scores: {
      authenticityScore,
      validationScore,
      complianceScore,
      trustScore,
      riskTier,
    },

    dataSummary: {
      totalDocuments: documentList.length,

      reviewedDocuments: documentList.filter((doc) =>
        ["VERIFIED", "REJECTED", "NEEDS_REVIEW"].includes(doc.status),
      ).length,

      totalValidationFields: fields.length,

      completedValidationFields: fields.filter((field) =>
        ["MATCH", "VERIFIED", "MISMATCH", "REJECTED"].includes(field.status),
      ).length,

      totalComplianceChecks: checks.length,

      completedComplianceChecks: checks.filter((check) =>
        ["PASS", "FAIL", "WARNING"].includes(check.status),
      ).length,
    },
  };
};
