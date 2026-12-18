import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("REVIEWER"),
  title: text("title").notNull().default("Compliance Analyst"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    caseNumber: text("case_number").notNull().unique(),
    applicantName: text("applicant_name").notNull(),
    applicantType: text("applicant_type").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    website: text("website"),
    jurisdiction: text("jurisdiction").notNull(),
    countryName: text("country_name").notNull(),
    registrationNumber: text("registration_number").notNull(),
    industry: text("industry").notNull(),
    declaredAmountUsd: integer("declared_amount_usd").notNull().default(0),
    beneficialOwner: text("beneficial_owner"),
    dateOfBirthOrInc: text("date_of_birth_or_inc"),
    documentExpiry: text("document_expiry"),
    address: text("address"),
    gdprConsent: boolean("gdpr_consent").notNull().default(true),
    regulatoryFrameworks: jsonb("regulatory_frameworks").notNull(),
    status: text("status").notNull().default("PENDING_REVIEW"),
    riskTier: text("risk_tier").notNull().default("MEDIUM"),
    trustScore: integer("trust_score").notNull().default(0),
    validationScore: integer("validation_score").notNull().default(0),
    authenticityScore: integer("authenticity_score").notNull().default(0),
    complianceScore: integer("compliance_score").notNull().default(0),
    aiSummary: text("ai_summary").notNull().default(""),
    decisionRationale: text("decision_rationale"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decidedById: uuid("decided_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    assignedToId: uuid("assigned_to_id").references(() => users.id, {
      onDelete: "set null",
    }),
    turnaroundMinutes: integer("turnaround_minutes"),
    submittedAt: timestamp("submitted_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("applications_status_idx").on(table.status),
    index("applications_risk_tier_idx").on(table.riskTier),
    index("applications_submitted_at_idx").on(table.submittedAt),
  ],
);

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    applicationId: uuid("application_id").references(() => applications.id, {
      onDelete: "cascade",
    }),
    fileName: text("file_name").notNull(),
    docType: text("doc_type").notNull(),
    mimeType: text("mime_type").notNull(),
    fileSize: integer("file_size").notNull(),
    storagePath: text("storage_path").notNull(),
    isUploaded: boolean("is_uploaded").notNull().default(false),
    sha256Hash: text("sha256_hash").notNull(),
    authenticityScore: integer("authenticity_score").notNull(),
    status: text("status").notNull(),
    metadataJson: jsonb("metadata_json").notNull(),
    forensicSignalsJson: jsonb("forensic_signals_json").notNull(),
    anomaliesJson: jsonb("anomalies_json").notNull(),
    ocrExcerpt: text("ocr_excerpt"),
    scannedAt: timestamp("scanned_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("documents_application_id_idx").on(table.applicationId),
    index("documents_sha256_idx").on(table.sha256Hash),
    index("documents_status_idx").on(table.status),
  ],
);

export const validationFields = pgTable(
  "validation_fields",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    documentId: uuid("document_id").references(() => documents.id, {
      onDelete: "set null",
    }),
    fieldKey: text("field_key").notNull(),
    fieldLabel: text("field_label").notNull(),
    category: text("category").notNull(),
    submittedValue: text("submitted_value").notNull(),
    extractedValue: text("extracted_value").notNull(),
    confidence: integer("confidence").notNull(),
    status: text("status").notNull(),
    note: text("note"),
    bboxJson: jsonb("bbox_json"),
    verifiedById: uuid("verified_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("validation_fields_app_idx").on(table.applicationId)],
);

export const complianceRules = pgTable("compliance_rules", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  framework: text("framework").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  severity: text("severity").notNull(),
  checkType: text("check_type").notNull(),
  threshold: integer("threshold").notNull().default(80),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const complianceChecks = pgTable(
  "compliance_checks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    ruleId: uuid("rule_id")
      .notNull()
      .references(() => complianceRules.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    evidence: text("evidence").notNull(),
    overrideReason: text("override_reason"),
    overriddenById: uuid("overridden_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    evaluatedAt: timestamp("evaluated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("compliance_checks_app_idx").on(table.applicationId),
    index("compliance_checks_rule_idx").on(table.ruleId),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    applicationId: uuid("application_id").references(() => applications.id, {
      onDelete: "set null",
    }),
    actorId: uuid("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    actorName: text("actor_name").notNull(),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    summary: text("summary").notNull(),
    detailsJson: jsonb("details_json"),
    eventHash: text("event_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("audit_logs_app_idx").on(table.applicationId),
    index("audit_logs_created_idx").on(table.createdAt),
    index("audit_logs_action_idx").on(table.action),
  ],
);

export const notificationPreferences = pgTable("notification_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),

  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),

  applicationUpdates: boolean("application_updates").notNull().default(true),

  documentAlerts: boolean("document_alerts").notNull().default(true),

  complianceAlerts: boolean("compliance_alerts").notNull().default(true),

  riskAlerts: boolean("risk_alerts").notNull().default(true),

  emailNotifications: boolean("email_notifications").notNull().default(true),

  theme: text("theme").notNull().default("system"),

  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
