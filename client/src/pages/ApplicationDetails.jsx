import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  Upload,
  FileText,
  ShieldCheck,
  AlertTriangle,
  CheckCircle,
  Clock,
  Activity,
  ClipboardCheck,
  Sparkles,
  Eye,
  Trash2,
  Edit3,
  Plus,
  X,
  UserCheck,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";

import Layout from "../components/Layout.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import DocumentPreviewModal from "../components/DocumentPreviewModal.jsx";
import { applicationService } from "../services/applicationService.js";
import { documentService } from "../services/documentService.js";
import { validationService } from "../services/validationService.js";
import { complianceService } from "../services/complianceService.js";
import { riskService } from "../services/riskService.js";
import { auditService } from "../services/auditService.js";
import { authService } from "../services/authService.js";
import { formatCurrencyUsd, formatFileSize } from "../utils/formatters.js";

function ApplicationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [application, setApplication] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [validationFields, setValidationFields] = useState([]);
  const [complianceChecks, setComplianceChecks] = useState([]);
  const [complianceRules, setComplianceRules] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState(null);

  const [uploading, setUploading] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [analyzingDocId, setAnalyzingDocId] = useState(null);
  const [submittingDecision, setSubmittingDecision] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [docType, setDocType] = useState("IDENTITY");
  const [previewDoc, setPreviewDoc] = useState(null);

  const [verifyingDocumentId, setVerifyingDocumentId] = useState(null);
  const [verificationForm, setVerificationForm] = useState({
    status: "VERIFIED",
    authenticityScore: 90,
    ocrExcerpt: "",
    forensicSignals: "",
    anomalies: "",
  });

  // Decision rationale
  const [decisionRationale, setDecisionRationale] = useState("");

  // Edit application modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete application modal
  const [showDeleteAppModal, setShowDeleteAppModal] = useState(false);
  const [deletingApp, setDeletingApp] = useState(false);

  // Add validation field form
  const [showValidationForm, setShowValidationForm] = useState(false);
  const [validationForm, setValidationForm] = useState({
    fieldKey: "",
    fieldLabel: "",
    category: "IDENTITY",
    submittedValue: "",
    extractedValue: "",
    confidence: 90,
    note: "",
  });

  // Manual compliance check & override
  const [showCheckForm, setShowCheckForm] = useState(false);
  const [checkForm, setCheckForm] = useState({
    ruleId: "",
    status: "PASS",
    evidence: "",
  });
  const [overridingCheckId, setOverridingCheckId] = useState(null);
  const [overrideForm, setOverrideForm] = useState({
    status: "PASS",
    evidence: "",
    overrideReason: "",
  });

  const inputClass =
    "w-full rounded-lg border border-(--app-border) bg-(--app-bg) px-3 py-2.5 text-sm text-(--app-text) outline-none focus:border-blue-500";
  const mutedClass = "text-(--app-muted)";
  const panelClass =
    "rounded-xl border border-(--app-border) bg-(--app-surface)";

  const notify = (text, type = "info") => {
    setActionMessage({ text, type });
  };

  const fetchDetails = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.allSettled([
        applicationService.getById(id),
        documentService.getByApplication(id),
        validationService.getByApplication(id),
        complianceService.getApplicationChecks(id),
        auditService.getByApplication(id),
        complianceService.getRules(),
        authService.listUsers(),
      ]);

      const [
        applicationResult,
        documentsResult,
        validationResult,
        complianceResult,
        auditResult,
        rulesResult,
        usersResult,
      ] = results;

      if (applicationResult.status === "rejected") {
        throw applicationResult.reason;
      }

      const currentApplication =
        applicationResult.value.application || applicationResult.value;
      setApplication(currentApplication);
      setDecisionRationale(currentApplication.decisionRationale || "");

      if (documentsResult.status === "fulfilled") {
        setDocuments(documentsResult.value.documents || []);
      }

      if (validationResult.status === "fulfilled") {
        setValidationFields(validationResult.value.validationFields || []);
      }

      if (complianceResult.status === "fulfilled") {
        setComplianceChecks(complianceResult.value.checks || []);
      }

      if (auditResult.status === "fulfilled") {
        setAuditLogs(auditResult.value.logs || []);
      }

      if (rulesResult.status === "fulfilled") {
        const rules = rulesResult.value.rules || [];
        setComplianceRules(rules);
        if (rules.length > 0) {
          setCheckForm((prev) => ({
            ...prev,
            ruleId: prev.ruleId || rules[0].id,
          }));
        }
      }

      if (usersResult.status === "fulfilled") {
        setUsers(usersResult.value.users || []);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load application details.",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  // Upload document
  const handleUpload = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;

    if (!selectedFile) {
      notify("Please select a document first.", "error");
      return;
    }

    const formData = new FormData();
    formData.append("document", selectedFile);
    formData.append("docType", docType);

    setUploading(true);
    setActionMessage(null);

    try {
      await documentService.upload(id, formData);
      setSelectedFile(null);
      form.reset();
      notify("Document uploaded successfully.", "success");
      await fetchDetails();
    } catch (err) {
      notify(err.response?.data?.message || "Document upload failed.", "error");
    } finally {
      setUploading(false);
    }
  };

  // Run AI OCR & Forensic Analysis on a document
  const handleAnalyzeDocument = async (documentId) => {
    setAnalyzingDocId(documentId);
    setActionMessage(null);

    try {
      const data = await documentService.analyzeWithAI(documentId);
      notify(
        `AI OCR scan finished: Authenticity ${data.document?.authenticityScore}%, checked ${data.validationFields?.length || 0} validation fields.`,
        "success",
      );
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message || "AI OCR & forensic analysis failed.",
        "error",
      );
    } finally {
      setAnalyzingDocId(null);
    }
  };

  // Delete document
  const handleDeleteDocument = async (documentId) => {
    setActionMessage(null);
    try {
      await documentService.remove(documentId);
      notify("Document removed.", "success");
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message || "Unable to delete document.",
        "error",
      );
    }
  };

  // Open manual verification form
  const openVerificationForm = (document) => {
    if (verifyingDocumentId === document.id) {
      setVerifyingDocumentId(null);
      return;
    }

    setVerifyingDocumentId(document.id);
    setVerificationForm({
      status:
        document.status === "UPLOADED" ? "VERIFIED" : document.status || "VERIFIED",
      authenticityScore: document.authenticityScore ?? 90,
      ocrExcerpt: document.ocrExcerpt || "",
      forensicSignals: Array.isArray(document.forensicSignalsJson)
        ? document.forensicSignalsJson.join(", ")
        : "",
      anomalies: Array.isArray(document.anomaliesJson)
        ? document.anomaliesJson.join(", ")
        : "",
    });
  };

  const handleVerificationChange = (e) => {
    const { name, value } = e.target;
    setVerificationForm((prev) => ({
      ...prev,
      [name]:
        name === "authenticityScore"
          ? value === ""
            ? ""
            : Number(value)
          : value,
    }));
  };

  const handleVerifyDocument = async (e, documentId) => {
    e.preventDefault();
    const score = Number(verificationForm.authenticityScore);

    if (
      verificationForm.authenticityScore === "" ||
      !Number.isInteger(score) ||
      score < 0 ||
      score > 100
    ) {
      notify("Authenticity score must be an integer from 0 to 100.", "error");
      return;
    }

    setVerifying(true);
    setActionMessage(null);

    try {
      await documentService.verify(documentId, {
        status: verificationForm.status,
        authenticityScore: score,
        ocrExcerpt: verificationForm.ocrExcerpt,
        forensicSignals: verificationForm.forensicSignals
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        anomalies: verificationForm.anomalies
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      });

      notify("Document verification saved successfully.", "success");
      setVerifyingDocumentId(null);
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message || "Document verification failed.",
        "error",
      );
    } finally {
      setVerifying(false);
    }
  };

  // Validation fields CRUD
  const handleCreateValidationField = async (e) => {
    e.preventDefault();
    setActionMessage(null);
    try {
      await validationService.create(id, {
        ...validationForm,
        confidence: Number(validationForm.confidence),
      });
      setShowValidationForm(false);
      setValidationForm({
        fieldKey: "",
        fieldLabel: "",
        category: "IDENTITY",
        submittedValue: "",
        extractedValue: "",
        confidence: 90,
        note: "",
      });
      notify("Validation field added.", "success");
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message || "Unable to add validation field.",
        "error",
      );
    }
  };

  const handleUpdateValidationStatus = async (fieldId, status) => {
    setActionMessage(null);
    try {
      await validationService.updateField(fieldId, { status });
      notify(`Validation field marked as ${status}.`, "success");
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message || "Unable to update validation field.",
        "error",
      );
    }
  };

  const handleDeleteValidationField = async (fieldId) => {
    setActionMessage(null);
    try {
      await validationService.deleteField(fieldId);
      notify("Validation field deleted.", "success");
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message || "Unable to delete validation field.",
        "error",
      );
    }
  };

  // Compliance evaluation & manual checks
  const handleEvaluateCompliance = async () => {
    setActionMessage(null);
    setEvaluating(true);

    try {
      const result = await complianceService.evaluateApplication(id);
      notify(
        `Compliance evaluation completed: ${result.passed} passed, ${result.failed} failed, ${result.warnings} warnings.`,
        "success",
      );
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message || "Compliance evaluation failed.",
        "error",
      );
    } finally {
      setEvaluating(false);
    }
  };

  const handleCreateManualCheck = async (e) => {
    e.preventDefault();
    setActionMessage(null);
    try {
      await complianceService.createCheck(id, checkForm);
      setShowCheckForm(false);
      setCheckForm((prev) => ({ ...prev, evidence: "" }));
      notify("Manual compliance check recorded.", "success");
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message || "Unable to record compliance check.",
        "error",
      );
    }
  };

  const handleSaveOverride = async (e, checkId) => {
    e.preventDefault();
    setActionMessage(null);
    try {
      await complianceService.updateCheck(checkId, overrideForm);
      setOverridingCheckId(null);
      notify("Compliance check updated.", "success");
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message || "Unable to update compliance check.",
        "error",
      );
    }
  };

  // Calculate risk
  const handleCalculateRisk = async () => {
    setCalculating(true);
    setActionMessage(null);

    try {
      const result = await riskService.calculate(id);
      notify(
        `Trust score updated: ${result.scores?.trustScore}% (${result.scores?.riskTier} risk).`,
        "success",
      );
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "Unable to calculate risk. Verify a document or complete validation/compliance checks first.",
        "error",
      );
    } finally {
      setCalculating(false);
    }
  };

  // Assign reviewer
  const handleAssignReviewer = async (assignedToId) => {
    if (!assignedToId) return;
    setActionMessage(null);
    try {
      await applicationService.assign(id, assignedToId);
      notify("Reviewer assigned successfully.", "success");
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message || "Unable to assign reviewer.",
        "error",
      );
    }
  };

  // Submit Final Decision
  const handleDecision = async (status) => {
    if (!decisionRationale.trim()) {
      notify("Please enter a decision rationale before submitting.", "error");
      return;
    }

    setSubmittingDecision(true);
    setActionMessage(null);
    try {
      await applicationService.submitDecision(id, {
        status,
        decisionRationale: decisionRationale.trim(),
      });
      notify(`Application marked as ${status}.`, "success");
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message || "Unable to submit application decision.",
        "error",
      );
    } finally {
      setSubmittingDecision(false);
    }
  };

  // Edit Application
  const openEditModal = () => {
    setEditForm({
      applicantName: application.applicantName || "",
      applicantType: application.applicantType || "ORGANIZATION",
      email: application.email || "",
      phone: application.phone || "",
      website: application.website || "",
      jurisdiction: application.jurisdiction || "",
      countryName: application.countryName || "",
      registrationNumber: application.registrationNumber || "",
      industry: application.industry || "",
      declaredAmountUsd: application.declaredAmountUsd ?? 0,
      beneficialOwner: application.beneficialOwner || "",
      address: application.address || "",
      gdprConsent: Boolean(application.gdprConsent),
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    setActionMessage(null);
    try {
      await applicationService.update(id, {
        ...editForm,
        declaredAmountUsd: Number(editForm.declaredAmountUsd || 0),
      });
      setShowEditModal(false);
      notify("Application details updated.", "success");
      await fetchDetails();
    } catch (err) {
      notify(
        err.response?.data?.message || "Unable to update application.",
        "error",
      );
    } finally {
      setSavingEdit(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Application Details">
        <div className="py-20 text-center text-blue-500">
          Loading application details...
        </div>
      </Layout>
    );
  }

  if (error || !application) {
    return (
      <Layout title="Application Details">
        <div className="py-12 text-center">
          <p className="text-red-500">{error || "Application not found."}</p>
          <Link
            to="/applications"
            className="mt-4 inline-block text-sm text-blue-500 hover:underline"
          >
            Back to Applications
          </Link>
        </div>
      </Layout>
    );
  }

  const frameworks = Array.isArray(application.regulatoryFrameworks)
    ? application.regulatoryFrameworks
    : [];

  return (
    <Layout
      title={application.applicantName}
      subtitle={`Case Number: ${application.caseNumber} · Submitted ${new Date(
        application.submittedAt,
      ).toLocaleDateString()}`}
      actions={
        <>
          <Link
            to="/applications"
            className="flex items-center gap-2 rounded-lg border border-(--app-border) px-4 py-2.5 text-sm transition hover:bg-(--app-card)"
          >
            <ArrowLeft size={16} />
            Back
          </Link>

          <button
            type="button"
            onClick={openEditModal}
            className="flex items-center gap-2 rounded-lg border border-(--app-border) px-4 py-2.5 text-sm transition hover:bg-(--app-card)"
          >
            <Edit3 size={16} />
            Edit Case
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteAppModal(true)}
            className="flex items-center gap-2 rounded-lg border border-red-500/30 px-4 py-2.5 text-sm text-red-500 transition hover:bg-red-500/10"
          >
            <Trash2 size={16} />
            Delete Case
          </button>

          <button
            type="button"
            onClick={fetchDetails}
            className="flex items-center gap-2 rounded-lg border border-(--app-border) px-4 py-2.5 text-sm transition hover:bg-(--app-card)"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </>
      }
    >
      {/* Action Message */}
      {actionMessage && (
        <div
          className={`mb-6 rounded-xl border p-4 text-sm ${
            actionMessage.type === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-500"
              : actionMessage.type === "success"
                ? "border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400"
                : "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-300"
          }`}
        >
          {actionMessage.text}
        </div>
      )}

      {/* Application Summary + Risk & Decision */}
      <section className="mb-6 grid gap-5 lg:grid-cols-3">
        <div className={`${panelClass} p-5 lg:col-span-2`}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-(--app-border) pb-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-500/10 p-3 text-blue-500">
                <FileText size={24} />
              </div>

              <div>
                <h2 className="text-lg font-semibold">
                  {application.applicantName}
                </h2>
                <p className={`text-sm ${mutedClass}`}>
                  {application.applicantType} · {application.industry}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <UserCheck size={16} className={mutedClass} />
              <select
                value={application.assignedToId || ""}
                onChange={(e) => handleAssignReviewer(e.target.value)}
                className="rounded-lg border border-(--app-border) bg-(--app-bg) px-3 py-1.5 text-xs text-(--app-text) outline-none focus:border-blue-500"
              >
                <option value="">Assign Reviewer...</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Info label="Email" value={application.email} />
            <Info label="Phone" value={application.phone} />
            <Info label="Website" value={application.website} />
            <Info label="Country" value={application.countryName} />
            <Info label="Jurisdiction" value={application.jurisdiction} />
            <Info
              label="Registration Number"
              value={application.registrationNumber}
            />
            <Info
              label="Declared Volume"
              value={formatCurrencyUsd(application.declaredAmountUsd)}
            />
            <Info
              label="Beneficial Owner"
              value={application.beneficialOwner}
            />
            <Info label="Address" value={application.address} />
            <Info
              label="GDPR Consent"
              value={application.gdprConsent ? "Recorded" : "Missing"}
            />
            <div className="sm:col-span-2">
              <p className="text-xs text-(--app-muted)">
                Regulatory Frameworks
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {frameworks.length > 0 ? (
                  frameworks.map((fw) => (
                    <span
                      key={fw}
                      className="rounded-md border border-(--app-border) bg-(--app-bg) px-2.5 py-0.5 text-xs font-medium"
                    >
                      {fw}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-(--app-muted)">None</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Risk Overview & Final Decision */}
        <div className={`${panelClass} flex flex-col justify-between p-5`}>
          <div>
            <h3 className="mb-4 font-semibold">Risk & Decision</h3>

            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className={`text-xs ${mutedClass}`}>Trust Score</p>
                <p className="mt-1 text-4xl font-bold text-blue-500">
                  {application.trustScore != null
                    ? `${application.trustScore}%`
                    : "N/A"}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <StatusBadge status={application.riskTier} />
                <StatusBadge status={application.status} />
              </div>
            </div>

            <button
              type="button"
              onClick={handleCalculateRisk}
              disabled={calculating}
              className="mb-5 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
            >
              <Activity size={17} />
              {calculating ? "Calculating..." : "Calculate Risk Score"}
            </button>
          </div>

          <div className="border-t border-(--app-border) pt-4">
            <label className={`mb-1.5 block text-xs ${mutedClass}`}>
              Reviewer Decision Rationale
            </label>
            <textarea
              rows="2"
              value={decisionRationale}
              onChange={(e) => setDecisionRationale(e.target.value)}
              placeholder="Document approval or rejection reason..."
              className={`${inputClass} mb-3`}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submittingDecision}
                onClick={() => handleDecision("APPROVED")}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-green-500 disabled:opacity-60"
              >
                <ThumbsUp size={14} />
                Approve
              </button>

              <button
                type="button"
                disabled={submittingDecision}
                onClick={() => handleDecision("REJECTED")}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-500 disabled:opacity-60"
              >
                <ThumbsDown size={14} />
                Reject
              </button>
            </div>

            {application.decidedAt && (
              <p className={`mt-2 text-xs ${mutedClass}`}>
                Last decided:{" "}
                {new Date(application.decidedAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Score Breakdown */}
      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        <ScoreCard
          title="Authenticity Score"
          value={application.authenticityScore}
          assessed={documents.some((doc) =>
            ["VERIFIED", "REJECTED", "NEEDS_REVIEW"].includes(doc.status),
          )}
        />

        <ScoreCard
          title="Validation Score"
          value={application.validationScore}
          assessed={validationFields.some((field) =>
            ["MATCH", "VERIFIED", "MISMATCH", "REJECTED"].includes(
              field.status,
            ),
          )}
        />

        <ScoreCard
          title="Compliance Score"
          value={application.complianceScore}
          assessed={complianceChecks.some((check) =>
            ["PASS", "FAIL", "WARNING"].includes(check.status),
          )}
        />
      </section>

      {/* Risk Explanation */}
      <section className={`${panelClass} mb-6 p-5`}>
        <h2 className="mb-4 text-lg font-semibold">Risk Assessment Summary</h2>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-(--app-border) bg-(--app-bg) p-4">
            <p className="text-sm font-medium">Document Assessment</p>
            <p className={`mt-1 text-xs ${mutedClass}`}>
              {documents.length === 0
                ? "No documents uploaded yet."
                : `${documents.filter((d) => d.status === "VERIFIED").length} verified, ${
                    documents.filter((d) => d.status === "REJECTED").length
                  } rejected, ${
                    documents.filter((d) => d.status === "NEEDS_REVIEW").length
                  } needing review.`}
            </p>
          </div>

          <div className="rounded-lg border border-(--app-border) bg-(--app-bg) p-4">
            <p className="text-sm font-medium">Validation Assessment</p>
            <p className={`mt-1 text-xs ${mutedClass}`}>
              {validationFields.length === 0
                ? "No validation fields recorded."
                : `${
                    validationFields.filter((f) =>
                      ["MATCH", "VERIFIED"].includes(f.status),
                    ).length
                  } matching, ${
                    validationFields.filter((f) =>
                      ["MISMATCH", "REJECTED"].includes(f.status),
                    ).length
                  } mismatching.`}
            </p>
          </div>

          <div className="rounded-lg border border-(--app-border) bg-(--app-bg) p-4">
            <p className="text-sm font-medium">Compliance Assessment</p>
            <p className={`mt-1 text-xs ${mutedClass}`}>
              {complianceChecks.length === 0
                ? "Run automatic evaluation to check rules."
                : `${complianceChecks.filter((c) => c.status === "PASS").length} passed, ${
                    complianceChecks.filter((c) => c.status === "FAIL").length
                  } failed, ${
                    complianceChecks.filter((c) => c.status === "WARNING")
                      .length
                  } warnings.`}
            </p>
          </div>
        </div>
      </section>

      {/* Documents */}
      <section className={`${panelClass} mb-6 p-5`}>
        <div className="mb-5 flex items-center gap-2">
          <FileText className="text-blue-500" size={21} />
          <h2 className="text-lg font-semibold">
            Documents & AI Forensic OCR
          </h2>
        </div>

        {/* Upload Form */}
        <form
          onSubmit={handleUpload}
          className="mb-6 grid gap-4 rounded-lg border border-(--app-border) bg-(--app-bg) p-4 md:grid-cols-3"
        >
          <div>
            <label className={`mb-2 block text-xs ${mutedClass}`}>
              Document Type
            </label>

            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className={inputClass}
            >
              <option value="IDENTITY">Identity Document</option>
              <option value="BUSINESS_REGISTRATION">
                Business Registration
              </option>
              <option value="ADDRESS_PROOF">Address Proof</option>
              <option value="FINANCIAL">Financial Document</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label className={`mb-2 block text-xs ${mutedClass}`}>
              Select File (PDF, JPG, PNG · max 10MB)
            </label>

            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              required
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className={`w-full text-sm ${mutedClass} file:mr-3 file:rounded-lg file:border-0 file:bg-(--app-card) file:px-3 file:py-2 file:text-(--app-text)`}
            />

            {selectedFile && (
              <p className="mt-1.5 text-xs text-green-600 dark:text-green-400">
                Selected: {selectedFile.name} (
                {formatFileSize(selectedFile.size)})
              </p>
            )}
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={uploading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
            >
              <Upload size={17} />
              {uploading ? "Uploading..." : "Upload Document"}
            </button>
          </div>
        </form>

        {/* Document List */}
        {documents.length > 0 ? (
          <div className="space-y-4">
            {documents.map((document) => (
              <div
                key={document.id}
                className="rounded-lg border border-(--app-border) p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <FileText className="mt-0.5 text-blue-500" size={21} />

                    <div>
                      <p className="text-sm font-semibold">
                        {document.fileName}
                      </p>
                      <p className={`mt-1 text-xs ${mutedClass}`}>
                        {document.docType} · {document.mimeType} ·{" "}
                        {formatFileSize(document.fileSize)}
                      </p>
                      <p className={`mt-0.5 font-mono text-xs ${mutedClass}`}>
                        SHA-256: {document.sha256Hash?.slice(0, 20)}...
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <StatusBadge status={document.status} />
                    <p className={`mt-2 text-xs ${mutedClass}`}>
                      Authenticity: {document.authenticityScore ?? "N/A"}%
                    </p>
                  </div>
                </div>

                {/* Forensic Signals & Anomalies */}
                {(document.forensicSignalsJson?.length > 0 ||
                  document.anomaliesJson?.length > 0 ||
                  document.ocrExcerpt) && (
                  <div className="mt-3 space-y-2 rounded-lg border border-(--app-border) bg-(--app-bg) p-3 text-xs">
                    {document.forensicSignalsJson?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {document.forensicSignalsJson.map((sig, idx) => (
                          <span
                            key={idx}
                            className="rounded-md bg-green-500/10 px-2 py-0.5 text-green-600 dark:text-green-400"
                          >
                            ✓ {sig}
                          </span>
                        ))}
                      </div>
                    )}

                    {document.anomaliesJson?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {document.anomaliesJson.map((anom, idx) => (
                          <span
                            key={idx}
                            className="rounded-md bg-yellow-500/10 px-2 py-0.5 text-yellow-700 dark:text-yellow-400"
                          >
                            ! {anom}
                          </span>
                        ))}
                      </div>
                    )}

                    {document.ocrExcerpt && (
                      <p className={`${mutedClass} line-clamp-2`}>
                        <span className="font-semibold text-(--app-text)">
                          OCR Excerpt:
                        </span>{" "}
                        {document.ocrExcerpt}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(document)}
                    className="flex items-center gap-1.5 rounded-lg border border-(--app-border) px-3 py-2 text-xs font-medium transition hover:bg-(--app-card)"
                  >
                    <Eye size={15} />
                    Preview
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAnalyzeDocument(document.id)}
                    disabled={analyzingDocId === document.id}
                    className="flex items-center gap-1.5 rounded-lg bg-purple-600/15 px-3 py-2 text-xs font-medium text-purple-500 transition hover:bg-purple-600/25 disabled:opacity-60"
                  >
                    <Sparkles size={15} />
                    {analyzingDocId === document.id
                      ? "Scanning with AI OCR..."
                      : "Run AI OCR Scan"}
                  </button>

                  <button
                    type="button"
                    onClick={() => openVerificationForm(document)}
                    className="flex items-center gap-1.5 rounded-lg border border-blue-500/30 px-3 py-2 text-xs font-medium text-blue-500 transition hover:bg-blue-500/10"
                  >
                    <ClipboardCheck size={15} />
                    {verifyingDocumentId === document.id
                      ? "Close Form"
                      : "Manual Verify"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteDocument(document.id)}
                    className="flex items-center gap-1.5 rounded-lg border border-red-500/20 px-3 py-2 text-xs font-medium text-red-500 transition hover:bg-red-500/10"
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                </div>

                {/* Manual Verification Form */}
                {verifyingDocumentId === document.id && (
                  <form
                    onSubmit={(e) => handleVerifyDocument(e, document.id)}
                    className="mt-4 space-y-4 rounded-lg border border-blue-500/20 bg-(--app-bg) p-4"
                  >
                    <h3 className="text-sm font-semibold text-blue-500">
                      Manual Verification Override
                    </h3>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <label className={`mb-1.5 block text-xs ${mutedClass}`}>
                          Verification Status
                        </label>
                        <select
                          name="status"
                          value={verificationForm.status}
                          onChange={handleVerificationChange}
                          className={inputClass}
                        >
                          <option value="VERIFIED">Verified</option>
                          <option value="REJECTED">Rejected</option>
                          <option value="NEEDS_REVIEW">Needs Review</option>
                        </select>
                      </div>

                      <div>
                        <label className={`mb-1.5 block text-xs ${mutedClass}`}>
                          Authenticity Score (0–100)
                        </label>
                        <input
                          type="number"
                          name="authenticityScore"
                          min="0"
                          max="100"
                          step="1"
                          required
                          value={verificationForm.authenticityScore}
                          onChange={handleVerificationChange}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={`mb-1.5 block text-xs ${mutedClass}`}>
                        OCR Extracted Text
                      </label>
                      <textarea
                        name="ocrExcerpt"
                        rows="3"
                        value={verificationForm.ocrExcerpt}
                        onChange={handleVerificationChange}
                        placeholder="Extracted document text..."
                        className={inputClass}
                      />
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <label className={`mb-1.5 block text-xs ${mutedClass}`}>
                          Forensic Signals (comma-separated)
                        </label>
                        <input
                          type="text"
                          name="forensicSignals"
                          value={verificationForm.forensicSignals}
                          onChange={handleVerificationChange}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={`mb-1.5 block text-xs ${mutedClass}`}>
                          Anomalies (comma-separated)
                        </label>
                        <input
                          type="text"
                          name="anomalies"
                          value={verificationForm.anomalies}
                          onChange={handleVerificationChange}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={verifying}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
                      >
                        <ShieldCheck size={15} />
                        {verifying ? "Saving..." : "Save Verification"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setVerifyingDocumentId(null)}
                        className="rounded-lg border border-(--app-border) px-4 py-2 text-xs transition hover:bg-(--app-card)"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyMessage message="No documents uploaded yet." />
        )}
      </section>

      {/* Validation Fields */}
      <section className={`${panelClass} mb-6 p-5`}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle className="text-green-500" size={21} />
            <h2 className="text-lg font-semibold">Validation Fields</h2>
          </div>

          <button
            type="button"
            onClick={() => setShowValidationForm((prev) => !prev)}
            className="flex items-center gap-1.5 rounded-lg border border-(--app-border) px-3 py-2 text-xs font-medium transition hover:bg-(--app-card)"
          >
            <Plus size={15} />
            Add Validation Field
          </button>
        </div>

        {showValidationForm && (
          <form
            onSubmit={handleCreateValidationField}
            className="mb-5 grid gap-3 rounded-lg border border-(--app-border) bg-(--app-bg) p-4 sm:grid-cols-3"
          >
            <input
              type="text"
              required
              placeholder="Field Key (e.g. taxId)"
              value={validationForm.fieldKey}
              onChange={(e) =>
                setValidationForm({ ...validationForm, fieldKey: e.target.value })
              }
              className={inputClass}
            />
            <input
              type="text"
              required
              placeholder="Field Label (e.g. Tax ID)"
              value={validationForm.fieldLabel}
              onChange={(e) =>
                setValidationForm({
                  ...validationForm,
                  fieldLabel: e.target.value,
                })
              }
              className={inputClass}
            />
            <select
              value={validationForm.category}
              onChange={(e) =>
                setValidationForm({
                  ...validationForm,
                  category: e.target.value,
                })
              }
              className={inputClass}
            >
              <option value="IDENTITY">Identity</option>
              <option value="CORPORATE">Corporate</option>
              <option value="CONTACT">Contact</option>
              <option value="JURISDICTION">Jurisdiction</option>
            </select>
            <input
              type="text"
              required
              placeholder="Submitted Value"
              value={validationForm.submittedValue}
              onChange={(e) =>
                setValidationForm({
                  ...validationForm,
                  submittedValue: e.target.value,
                })
              }
              className={inputClass}
            />
            <input
              type="text"
              required
              placeholder="Extracted Value"
              value={validationForm.extractedValue}
              onChange={(e) =>
                setValidationForm({
                  ...validationForm,
                  extractedValue: e.target.value,
                })
              }
              className={inputClass}
            />
            <input
              type="number"
              min="0"
              max="100"
              placeholder="Confidence %"
              value={validationForm.confidence}
              onChange={(e) =>
                setValidationForm({
                  ...validationForm,
                  confidence: e.target.value,
                })
              }
              className={inputClass}
            />

            <div className="flex justify-end gap-2 sm:col-span-3">
              <button
                type="button"
                onClick={() => setShowValidationForm(false)}
                className="rounded-lg border border-(--app-border) px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                Save Field
              </button>
            </div>
          </form>
        )}

        {validationFields.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-(--app-card) text-xs uppercase text-(--app-muted)">
                <tr>
                  <th className="px-3 py-3">Field</th>
                  <th className="px-3 py-3">Submitted Value</th>
                  <th className="px-3 py-3">Extracted Value</th>
                  <th className="px-3 py-3">Confidence</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {validationFields.map((field) => (
                  <tr
                    key={field.id}
                    className="border-t border-(--app-border)"
                  >
                    <td className="px-3 py-4 font-medium">
                      {field.fieldLabel}
                    </td>
                    <td className={`px-3 py-4 ${mutedClass}`}>
                      {field.submittedValue || "-"}
                    </td>
                    <td className={`px-3 py-4 ${mutedClass}`}>
                      {field.extractedValue || "-"}
                    </td>
                    <td className="px-3 py-4">
                      {field.confidence != null
                        ? `${field.confidence}%`
                        : "N/A"}
                    </td>
                    <td className="px-3 py-4">
                      <StatusBadge status={field.status} />
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateValidationStatus(field.id, "VERIFIED")
                          }
                          className="rounded border border-green-500/30 px-2 py-1 text-xs text-green-500 hover:bg-green-500/10"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateValidationStatus(field.id, "REJECTED")
                          }
                          className="rounded border border-red-500/30 px-2 py-1 text-xs text-red-500 hover:bg-red-500/10"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteValidationField(field.id)}
                          className="rounded border border-(--app-border) p-1 text-(--app-muted) hover:text-red-500"
                          title="Delete field"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyMessage message="No validation fields available. Run AI OCR Scan on a document or add a field manually." />
        )}
      </section>

      {/* Compliance Checks */}
      <section className={`${panelClass} mb-6 p-5`}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-purple-500" size={21} />
            <h2 className="text-lg font-semibold">Compliance Checks</h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowCheckForm((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-lg border border-(--app-border) px-3 py-2 text-xs font-medium transition hover:bg-(--app-card)"
            >
              <Plus size={15} />
              Manual Check
            </button>

            <button
              type="button"
              onClick={handleEvaluateCompliance}
              disabled={evaluating}
              className="flex items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ShieldCheck size={16} />
              {evaluating ? "Evaluating..." : "Run Automatic Evaluation"}
            </button>
          </div>
        </div>

        {showCheckForm && (
          <form
            onSubmit={handleCreateManualCheck}
            className="mb-5 grid gap-3 rounded-lg border border-(--app-border) bg-(--app-bg) p-4 sm:grid-cols-3"
          >
            <select
              required
              value={checkForm.ruleId}
              onChange={(e) =>
                setCheckForm({ ...checkForm, ruleId: e.target.value })
              }
              className={inputClass}
            >
              {complianceRules.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} - {r.title}
                </option>
              ))}
            </select>

            <select
              value={checkForm.status}
              onChange={(e) =>
                setCheckForm({ ...checkForm, status: e.target.value })
              }
              className={inputClass}
            >
              <option value="PASS">PASS</option>
              <option value="WARNING">WARNING</option>
              <option value="FAIL">FAIL</option>
              <option value="NOT_APPLICABLE">NOT APPLICABLE</option>
            </select>

            <input
              type="text"
              required
              placeholder="Evidence / assessment note..."
              value={checkForm.evidence}
              onChange={(e) =>
                setCheckForm({ ...checkForm, evidence: e.target.value })
              }
              className={inputClass}
            />

            <div className="flex justify-end gap-2 sm:col-span-3">
              <button
                type="button"
                onClick={() => setShowCheckForm(false)}
                className="rounded-lg border border-(--app-border) px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-500"
              >
                Save Check
              </button>
            </div>
          </form>
        )}

        {complianceChecks.length > 0 ? (
          <div className="space-y-3">
            {complianceChecks.map((check) => (
              <div
                key={check.id}
                className="rounded-lg border border-(--app-border) p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {check.ruleCode && (
                        <span className="rounded bg-purple-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-purple-500">
                          {check.ruleCode}
                        </span>
                      )}
                      <p className="font-medium">
                        {check.ruleTitle || check.title || "Compliance Rule"}
                      </p>
                    </div>

                    <p className={`mt-1 text-xs ${mutedClass}`}>
                      {check.framework || "Framework"} · Severity:{" "}
                      {check.severity || "MEDIUM"}
                    </p>

                    <p className={`mt-2 text-sm ${mutedClass}`}>
                      {check.evidence || "No evidence provided"}
                    </p>

                    {check.overrideReason && (
                      <p className="mt-1 text-xs text-blue-500">
                        Override note: {check.overrideReason}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <StatusBadge status={check.status} />
                    <button
                      type="button"
                      onClick={() => {
                        if (overridingCheckId === check.id) {
                          setOverridingCheckId(null);
                        } else {
                          setOverridingCheckId(check.id);
                          setOverrideForm({
                            status: check.status,
                            evidence: check.evidence || "",
                            overrideReason: check.overrideReason || "",
                          });
                        }
                      }}
                      className="rounded-lg border border-(--app-border) px-2.5 py-1 text-xs hover:bg-(--app-card)"
                    >
                      Override
                    </button>
                  </div>
                </div>

                {overridingCheckId === check.id && (
                  <form
                    onSubmit={(e) => handleSaveOverride(e, check.id)}
                    className="mt-4 grid gap-3 rounded-lg border border-(--app-border) bg-(--app-bg) p-3 sm:grid-cols-3"
                  >
                    <select
                      value={overrideForm.status}
                      onChange={(e) =>
                        setOverrideForm({
                          ...overrideForm,
                          status: e.target.value,
                        })
                      }
                      className={inputClass}
                    >
                      <option value="PASS">PASS</option>
                      <option value="WARNING">WARNING</option>
                      <option value="FAIL">FAIL</option>
                      <option value="NOT_APPLICABLE">NOT APPLICABLE</option>
                    </select>

                    <input
                      type="text"
                      placeholder="Updated evidence"
                      value={overrideForm.evidence}
                      onChange={(e) =>
                        setOverrideForm({
                          ...overrideForm,
                          evidence: e.target.value,
                        })
                      }
                      className={inputClass}
                    />

                    <input
                      type="text"
                      required
                      placeholder="Override justification..."
                      value={overrideForm.overrideReason}
                      onChange={(e) =>
                        setOverrideForm({
                          ...overrideForm,
                          overrideReason: e.target.value,
                        })
                      }
                      className={inputClass}
                    />

                    <div className="flex justify-end gap-2 sm:col-span-3">
                      <button
                        type="button"
                        onClick={() => setOverridingCheckId(null)}
                        className="rounded border border-(--app-border) px-3 py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Save Override
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyMessage message="No compliance checks available. Click Run Automatic Evaluation." />
        )}
      </section>

      {/* Audit History */}
      <section className={`${panelClass} p-5`}>
        <div className="mb-5 flex items-center gap-2">
          <Clock className="text-yellow-500" size={21} />
          <h2 className="text-lg font-semibold">Audit History</h2>
        </div>

        {auditLogs.length > 0 ? (
          <div className="space-y-4">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex gap-3 border-l-2 border-blue-500/50 pb-3 pl-4"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-blue-500">
                    {log.action}
                  </p>
                  <p className="mt-1 text-sm">{log.summary}</p>
                  <p className={`mt-1 text-xs ${mutedClass}`}>
                    {log.actorName} ({log.actorRole}) ·{" "}
                    {log.createdAt
                      ? new Date(log.createdAt).toLocaleString()
                      : ""}{" "}
                    · Hash: {log.eventHash?.slice(0, 12)}...
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyMessage message="No audit history available." />
        )}
      </section>

      {/* Document Preview Modal */}
      {previewDoc && (
        <DocumentPreviewModal
          document={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
      )}

      {/* Edit Application Modal */}
      {showEditModal && editForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-(--app-border) bg-(--app-surface) p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold">Edit Application</h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="rounded-lg p-2 text-(--app-muted) hover:bg-(--app-card)"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="grid gap-4 sm:grid-cols-2">
              {[
                { name: "applicantName", label: "Applicant Name", required: true },
                { name: "email", label: "Email", type: "email", required: true },
                { name: "phone", label: "Phone" },
                { name: "website", label: "Website" },
                {
                  name: "registrationNumber",
                  label: "Registration Number",
                  required: true,
                },
                { name: "jurisdiction", label: "Jurisdiction", required: true },
                { name: "countryName", label: "Country", required: true },
                { name: "industry", label: "Industry", required: true },
                {
                  name: "declaredAmountUsd",
                  label: "Declared Volume (USD)",
                  type: "number",
                },
                { name: "beneficialOwner", label: "Beneficial Owner" },
              ].map((field) => (
                <div key={field.name}>
                  <label className="mb-1.5 block text-xs text-(--app-muted)">
                    {field.label}
                  </label>
                  <input
                    type={field.type || "text"}
                    value={editForm[field.name]}
                    required={field.required}
                    min={field.type === "number" ? 0 : undefined}
                    onChange={(e) =>
                      setEditForm({ ...editForm, [field.name]: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              ))}

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs text-(--app-muted)">
                  Address
                </label>
                <input
                  type="text"
                  value={editForm.address}
                  onChange={(e) =>
                    setEditForm({ ...editForm, address: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="flex items-center gap-2 text-sm text-(--app-muted)">
                  <input
                    type="checkbox"
                    checked={editForm.gdprConsent}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        gdprConsent: e.target.checked,
                      })
                    }
                    className="accent-blue-500"
                  />
                  GDPR Consent Recorded
                </label>
              </div>

              <div className="mt-2 flex justify-end gap-3 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="rounded-lg border border-(--app-border) px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Application Confirmation Modal */}
      {showDeleteAppModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-(--app-border) bg-(--app-surface) p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-500">
                <AlertTriangle size={20} />
                <h3 className="text-lg font-bold">Delete Application</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteAppModal(false)}
                className="rounded-lg p-1.5 text-(--app-muted) hover:bg-(--app-card)"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mb-5 text-sm text-(--app-muted)">
              Permanently delete{" "}
              <span className="font-semibold text-(--app-text)">
                {application.applicantName}
              </span>{" "}
              ({application.caseNumber})? All attached documents, validation
              fields, and compliance checks will be removed.
            </p>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteAppModal(false)}
                className="rounded-lg border border-(--app-border) px-4 py-2 text-sm text-(--app-muted) hover:bg-(--app-card)"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingApp}
                onClick={async () => {
                  setDeletingApp(true);
                  setActionMessage(null);
                  try {
                    await applicationService.remove(id);
                    navigate("/applications", { replace: true });
                  } catch (err) {
                    setShowDeleteAppModal(false);
                    notify(
                      err.response?.data?.message ||
                        "Unable to delete application.",
                      "error",
                    );
                  } finally {
                    setDeletingApp(false);
                  }
                }}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60"
              >
                <Trash2 size={15} />
                {deletingApp ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <p className="text-xs text-(--app-muted)">{label}</p>
      <p className="mt-1 wrap-break-word text-sm text-(--app-text)">
        {value || "Not provided"}
      </p>
    </div>
  );
}

function ScoreCard({ title, value, assessed = true }) {
  return (
    <div className="rounded-xl border border-(--app-border) bg-(--app-surface) p-5">
      <p className="text-sm text-(--app-muted)">{title}</p>
      <p className="mt-3 text-3xl font-bold text-(--app-text)">
        {assessed && value != null ? `${value}%` : "Not Assessed"}
      </p>
    </div>
  );
}

function EmptyMessage({ message }) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm text-(--app-muted)">
      <AlertTriangle size={17} />
      {message}
    </div>
  );
}

export default ApplicationDetails;
