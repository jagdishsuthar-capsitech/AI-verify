import { useCallback, useEffect, useState } from "react";
import {
  ClipboardCheck,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  AlertTriangle,
  X,
} from "lucide-react";

import Layout from "../components/Layout.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { complianceService } from "../services/complianceService.js";
import { formatLabel } from "../utils/formatters.js";

const initialRuleForm = {
  code: "",
  framework: "KYC",
  title: "",
  description: "",
  severity: "HIGH",
  checkType: "DOCUMENT_VERIFICATION",
  threshold: 80,
};

function Compliance() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [frameworkFilter, setFrameworkFilter] = useState("");
  const [search, setSearch] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [ruleForm, setRuleForm] = useState(initialRuleForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchRules = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await complianceService.getRules();
      setRules(data.rules || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load compliance rules.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const handleSeedRules = async () => {
    setActionMessage("");
    try {
      const data = await complianceService.seedRules();
      setActionMessage(data.message || "Default rules synced.");
      setRules(data.rules || []);
    } catch (err) {
      setActionMessage(
        err.response?.data?.message || "Unable to seed compliance rules.",
      );
    }
  };

  const handleToggleRule = async (rule) => {
    setActionMessage("");
    try {
      await complianceService.updateRule(rule.id, {
        isActive: !rule.isActive,
      });
      setActionMessage(
        `Rule ${rule.code} ${!rule.isActive ? "activated" : "paused"}.`,
      );
      await fetchRules();
    } catch (err) {
      setActionMessage(
        err.response?.data?.message || "Unable to update rule status.",
      );
    }
  };

  const handleCreateRule = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);

    try {
      await complianceService.createRule({
        ...ruleForm,
        threshold: Number(ruleForm.threshold),
      });
      setShowCreateModal(false);
      setRuleForm(initialRuleForm);
      setActionMessage("Compliance rule created successfully.");
      await fetchRules();
    } catch (err) {
      setFormError(
        err.response?.data?.message || "Unable to create compliance rule.",
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredRules = rules.filter((rule) => {
    if (frameworkFilter && rule.framework !== frameworkFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        rule.code?.toLowerCase().includes(q) ||
        rule.title?.toLowerCase().includes(q) ||
        rule.description?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const inputClass =
    "w-full rounded-lg border border-(--app-border) bg-(--app-bg) px-3 py-2.5 text-sm text-(--app-text) outline-none focus:border-blue-500";

  return (
    <Layout
      title="Compliance Rules & Frameworks"
      subtitle="Configure automated AML, KYC, GDPR, and FATF verification rules."
      actions={
        <>
          <button
            type="button"
            onClick={handleSeedRules}
            className="flex items-center gap-2 rounded-lg border border-(--app-border) px-4 py-2.5 text-sm transition hover:bg-(--app-card)"
          >
            <Sparkles size={16} className="text-purple-500" />
            Sync Default Rules
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError("");
              setShowCreateModal(true);
            }}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            <Plus size={17} />
            New Rule
          </button>
        </>
      }
    >
      {actionMessage && (
        <div className="mb-6 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4 text-sm text-blue-600 dark:text-blue-300">
          {actionMessage}
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 grid gap-4 rounded-xl border border-(--app-border) bg-(--app-surface) p-4 md:grid-cols-3">
        <div className="flex items-center gap-3 rounded-lg border border-(--app-border) bg-(--app-bg) px-3 md:col-span-2">
          <Search size={18} className="text-(--app-muted)" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by rule code, title, or description..."
            className="w-full bg-transparent py-2.5 text-sm text-(--app-text) outline-none placeholder:text-(--app-muted)"
          />
        </div>

        <select
          value={frameworkFilter}
          onChange={(e) => setFrameworkFilter(e.target.value)}
          className={inputClass}
        >
          <option value="">All Frameworks</option>
          <option value="KYC">KYC</option>
          <option value="AML">AML</option>
          <option value="FATF">FATF</option>
          <option value="GDPR">GDPR</option>
        </select>
      </div>

      {/* Rules List */}
      <div className="rounded-xl border border-(--app-border) bg-(--app-surface)">
        <div className="flex items-center justify-between border-b border-(--app-border) p-5">
          <div className="flex items-center gap-2">
            <ClipboardCheck size={20} className="text-blue-500" />
            <h3 className="font-semibold">
              Active Policy Rules ({filteredRules.length})
            </h3>
          </div>

          <button
            type="button"
            onClick={fetchRules}
            className="flex items-center gap-1.5 text-xs text-(--app-muted) hover:text-(--app-text)"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="p-10 text-center text-blue-500">
            Loading compliance rules...
          </p>
        ) : error ? (
          <p className="p-10 text-center text-red-500">{error}</p>
        ) : filteredRules.length === 0 ? (
          <div className="p-12 text-center text-(--app-muted)">
            <ShieldAlert size={34} className="mx-auto mb-3 opacity-70" />
            <p className="font-medium text-(--app-text)">
              No compliance rules matched
            </p>
            <p className="mt-1 text-sm">
              Create a rule or click Sync Default Rules to get started.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-(--app-border)">
            {filteredRules.map((rule) => (
              <div
                key={rule.id}
                className="flex flex-wrap items-start justify-between gap-4 p-5 transition hover:bg-(--app-card)/40"
              >
                <div className="max-w-2xl space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-blue-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-blue-500">
                      {rule.code}
                    </span>
                    <span className="rounded-md border border-(--app-border) bg-(--app-bg) px-2.5 py-0.5 text-xs font-medium">
                      {rule.framework}
                    </span>
                    <StatusBadge status={rule.severity} />
                  </div>

                  <h4 className="text-base font-semibold">{rule.title}</h4>
                  <p className="text-sm text-(--app-muted)">
                    {rule.description}
                  </p>
                  <p className="text-xs text-(--app-muted)">
                    Evaluator: {formatLabel(rule.checkType)} · Required
                    Threshold: {rule.threshold}%
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      rule.isActive
                        ? "bg-green-500/10 text-green-500"
                        : "bg-(--app-card) text-(--app-muted)"
                    }`}
                  >
                    {rule.isActive ? "Active" : "Paused"}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleToggleRule(rule)}
                    className="rounded-lg border border-(--app-border) px-3 py-1.5 text-xs font-medium transition hover:bg-(--app-card)"
                  >
                    {rule.isActive ? "Disable" : "Enable"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(rule)}
                    className="flex items-center gap-1 rounded-lg border border-red-500/20 px-3 py-1.5 text-xs font-medium text-red-500 transition hover:bg-red-500/10"
                    title="Delete rule"
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Rule Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-(--app-border) bg-(--app-surface) p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">Create Compliance Rule</h3>
                <p className="mt-1 text-xs text-(--app-muted)">
                  Add a policy rule evaluated across applications.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-2 text-(--app-muted) hover:bg-(--app-card)"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateRule} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs text-(--app-muted)">
                    Rule Code
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. AML-DOC-005"
                    value={ruleForm.code}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, code: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-(--app-muted)">
                    Framework
                  </label>
                  <select
                    value={ruleForm.framework}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, framework: e.target.value })
                    }
                    className={inputClass}
                  >
                    <option value="KYC">KYC</option>
                    <option value="AML">AML</option>
                    <option value="FATF">FATF</option>
                    <option value="GDPR">GDPR</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-(--app-muted)">
                  Rule Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter rule title"
                  value={ruleForm.title}
                  onChange={(e) =>
                    setRuleForm({ ...ruleForm, title: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-(--app-muted)">
                  Description
                </label>
                <textarea
                  rows="2"
                  required
                  placeholder="Describe what this rule validates..."
                  value={ruleForm.description}
                  onChange={(e) =>
                    setRuleForm({ ...ruleForm, description: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs text-(--app-muted)">
                    Check Type
                  </label>
                  <select
                    value={ruleForm.checkType}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, checkType: e.target.value })
                    }
                    className={inputClass}
                  >
                    <option value="DOCUMENT_VERIFICATION">
                      Document Verification
                    </option>
                    <option value="VALIDATION_SCORE">Validation Score</option>
                    <option value="AUTHENTICITY_SCORE">
                      Authenticity Score
                    </option>
                    <option value="COMPLIANCE_CONSENT">GDPR Consent</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-(--app-muted)">
                    Severity
                  </label>
                  <select
                    value={ruleForm.severity}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, severity: e.target.value })
                    }
                    className={inputClass}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-(--app-muted)">
                    Threshold (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={ruleForm.threshold}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, threshold: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              {formError && (
                <p className="rounded-lg bg-red-500/10 p-3 text-xs text-red-500">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-(--app-border) px-4 py-2.5 text-sm text-(--app-muted) hover:bg-(--app-card)"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                >
                  {saving ? "Creating..." : "Create Rule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Rule Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-(--app-border) bg-(--app-surface) p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-500">
                <AlertTriangle size={20} />
                <h3 className="text-lg font-bold">Delete Compliance Rule</h3>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg p-1.5 text-(--app-muted) hover:bg-(--app-card)"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mb-5 text-sm text-(--app-muted)">
              Are you sure you want to delete rule{" "}
              <span className="font-mono font-semibold text-(--app-text)">
                {deleteTarget.code}
              </span>{" "}
              ({deleteTarget.title})? Any existing compliance check records
              linked to this rule will also be removed.
            </p>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-(--app-border) px-4 py-2 text-sm text-(--app-muted) hover:bg-(--app-card)"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  setActionMessage("");
                  try {
                    await complianceService.deleteRule(deleteTarget.id);
                    setActionMessage(
                      `Rule ${deleteTarget.code} deleted successfully.`,
                    );
                    setDeleteTarget(null);
                    await fetchRules();
                  } catch (err) {
                    setActionMessage(
                      err.response?.data?.message ||
                        "Unable to delete compliance rule.",
                    );
                    setDeleteTarget(null);
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60"
              >
                <Trash2 size={15} />
                {deleting ? "Deleting..." : "Delete Rule"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

export default Compliance;
