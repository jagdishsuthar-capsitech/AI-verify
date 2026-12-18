import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Search,
  FileText,
  X,
  Eye,
  Trash2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import Layout from "../components/Layout.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { applicationService } from "../services/applicationService.js";

const initialForm = {
  applicantName: "",
  applicantType: "ORGANIZATION",
  email: "",
  phone: "",
  website: "",
  jurisdiction: "",
  countryName: "",
  registrationNumber: "",
  industry: "",
  declaredAmountUsd: "",
  beneficialOwner: "",
  address: "",
  gdprConsent: true,
  regulatoryFrameworks: ["AML", "KYC"],
};

function Applications() {
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [riskTier, setRiskTier] = useState("");
  const [page, setPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formData, setFormData] = useState(initialForm);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await applicationService.getAll({
        search: search || undefined,
        status: status || undefined,
        riskTier: riskTier || undefined,
        page,
        limit: 10,
      });

      setApplications(data.applications || []);
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  }, [search, status, riskTier, page]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleFrameworkChange = (e) => {
    const { value, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      regulatoryFrameworks: checked
        ? [...prev.regulatoryFrameworks, value]
        : prev.regulatoryFrameworks.filter((item) => item !== value),
    }));
  };

  const handleCreateApplication = async (e) => {
    e.preventDefault();

    setFormError("");
    setSaving(true);

    try {
      await applicationService.create({
        ...formData,
        declaredAmountUsd:
          formData.declaredAmountUsd === ""
            ? 0
            : Number(formData.declaredAmountUsd),
      });

      setShowForm(false);
      setFormData(initialForm);
      setPage(1);

      await fetchApplications();
    } catch (err) {
      setFormError(
        err.response?.data?.message || "Unable to create application.",
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-(--app-border) bg-(--app-bg) px-3 py-2.5 text-sm text-(--app-text) outline-none focus:border-blue-500";

  return (
    <Layout
      title="Applications"
      subtitle="Manage, filter, and inspect applicant KYC/AML verification records."
      actions={
        <button
          type="button"
          onClick={() => {
            setFormError("");
            setShowForm(true);
          }}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
        >
          <Plus size={18} />
          New Application
        </button>
      }
    >
      {/* Search and Filters */}
      <div className="mb-6 grid gap-4 rounded-xl border border-(--app-border) bg-(--app-surface) p-4 md:grid-cols-3">
        <div className="flex items-center gap-3 rounded-lg border border-(--app-border) bg-(--app-bg) px-3">
          <Search size={18} className="text-(--app-muted)" />

          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by applicant, case #, or email..."
            className="w-full bg-transparent py-2.5 text-sm text-(--app-text) outline-none placeholder:text-(--app-muted)"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className={inputClass}
        >
          <option value="">All Statuses</option>
          <option value="PENDING_REVIEW">Pending Review</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>

        <select
          value={riskTier}
          onChange={(e) => {
            setPage(1);
            setRiskTier(e.target.value);
          }}
          className={inputClass}
        >
          <option value="">All Risk Tiers</option>
          <option value="LOW">Low Risk</option>
          <option value="MEDIUM">Medium Risk</option>
          <option value="HIGH">High Risk</option>
        </select>
      </div>

      {/* Applications Table */}
      <div className="overflow-hidden rounded-xl border border-(--app-border) bg-(--app-surface)">
        <div className="flex items-center justify-between border-b border-(--app-border) p-5">
          <h2 className="font-semibold">
            All Applications
            <span className="ml-2 text-sm font-normal text-(--app-muted)">
              ({pagination.total})
            </span>
          </h2>
        </div>

        {loading ? (
          <p className="p-10 text-center text-blue-500">
            Loading applications...
          </p>
        ) : error ? (
          <p className="p-10 text-center text-red-500">{error}</p>
        ) : applications.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={35} className="mx-auto mb-3 text-(--app-muted)" />

            <p className="font-medium">No applications found</p>

            <p className="mt-2 text-sm text-(--app-muted)">
              Create a new application or adjust your filters to get started.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-(--app-card) text-xs uppercase text-(--app-muted)">
                  <tr>
                    <th className="px-5 py-4">Applicant</th>
                    <th className="px-5 py-4">Case Number</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Risk Tier</th>
                    <th className="px-5 py-4">Trust Score</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {applications.map((application) => (
                    <tr
                      key={application.id}
                      className="border-t border-(--app-border) transition hover:bg-(--app-card)/50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium">{application.applicantName}</p>
                        <p className="mt-1 text-xs text-(--app-muted)">
                          {application.email}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-(--app-muted)">
                        {application.caseNumber}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={application.status} />
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={application.riskTier} />
                      </td>

                      <td className="px-5 py-4 font-medium">
                        {application.trustScore != null
                          ? `${application.trustScore}%`
                          : "Not scored"}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <Link
                            to={`/applications/${application.id}`}
                            className="inline-flex items-center gap-1.5 text-blue-500 transition hover:text-blue-400"
                          >
                            <Eye size={16} />
                            Review
                          </Link>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(application)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/20 px-2.5 py-1 text-xs text-red-500 transition hover:bg-red-500/10"
                            title="Delete application"
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-(--app-border) px-5 py-4 text-sm">
                <p className="text-(--app-muted)">
                  Page {pagination.page} of {pagination.totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex items-center gap-1 rounded-lg border border-(--app-border) px-3 py-1.5 disabled:opacity-40"
                  >
                    <ChevronLeft size={16} />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="flex items-center gap-1 rounded-lg border border-(--app-border) px-3 py-1.5 disabled:opacity-40"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Application Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-(--app-border) bg-(--app-surface) p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">Create Application</h2>
                <p className="mt-1 text-sm text-(--app-muted)">
                  Enter the applicant's entity and regulatory details.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-(--app-muted) transition hover:bg-(--app-card) hover:text-(--app-text)"
              >
                <X size={21} />
              </button>
            </div>

            <form
              onSubmit={handleCreateApplication}
              className="grid gap-4 sm:grid-cols-2"
            >
              {[
                {
                  name: "applicantName",
                  label: "Applicant Name *",
                  placeholder: "Enter applicant name",
                  required: true,
                },
                {
                  name: "email",
                  label: "Email Address *",
                  placeholder: "Enter email address",
                  type: "email",
                  required: true,
                },
                {
                  name: "phone",
                  label: "Phone Number",
                  placeholder: "Enter phone number",
                },
                {
                  name: "registrationNumber",
                  label: "Registration Number *",
                  placeholder: "Enter registration number",
                  required: true,
                },
                {
                  name: "jurisdiction",
                  label: "Jurisdiction *",
                  placeholder: "e.g. Delaware, UK, EU",
                  required: true,
                },
                {
                  name: "countryName",
                  label: "Country *",
                  placeholder: "Enter country",
                  required: true,
                },
                {
                  name: "industry",
                  label: "Industry *",
                  placeholder: "e.g. FinTech, Healthcare",
                  required: true,
                },
                {
                  name: "declaredAmountUsd",
                  label: "Declared Volume (USD)",
                  placeholder: "0",
                  type: "number",
                },
                {
                  name: "beneficialOwner",
                  label: "Beneficial Owner",
                  placeholder: "Primary UBO name",
                },
                {
                  name: "website",
                  label: "Website",
                  placeholder: "https://example.com",
                },
              ].map((field) => (
                <div key={field.name}>
                  <label className="mb-1.5 block text-xs text-(--app-muted)">
                    {field.label}
                  </label>

                  <input
                    type={field.type || "text"}
                    name={field.name}
                    value={formData[field.name]}
                    onChange={handleChange}
                    placeholder={field.placeholder}
                    required={field.required}
                    min={field.type === "number" ? 0 : undefined}
                    className={inputClass}
                  />
                </div>
              ))}

              <div>
                <label className="mb-1.5 block text-xs text-(--app-muted)">
                  Applicant Type *
                </label>

                <select
                  name="applicantType"
                  value={formData.applicantType}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="ORGANIZATION">Organization</option>
                  <option value="INDIVIDUAL">Individual</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-(--app-muted)">
                  Address
                </label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Registered street address"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs text-(--app-muted)">
                  Regulatory Frameworks
                </label>

                <div className="flex flex-wrap gap-4">
                  {["AML", "KYC", "GDPR", "FATF"].map((framework) => (
                    <label
                      key={framework}
                      className="flex items-center gap-2 text-sm text-(--app-muted)"
                    >
                      <input
                        type="checkbox"
                        value={framework}
                        checked={formData.regulatoryFrameworks.includes(
                          framework,
                        )}
                        onChange={handleFrameworkChange}
                        className="accent-blue-500"
                      />

                      {framework}
                    </label>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="flex items-center gap-2 text-sm text-(--app-muted)">
                  <input
                    type="checkbox"
                    name="gdprConsent"
                    checked={formData.gdprConsent}
                    onChange={handleChange}
                    className="accent-blue-500"
                  />
                  Applicant has provided explicit GDPR data processing consent
                </label>
              </div>

              {formError && (
                <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500 sm:col-span-2">
                  {formError}
                </p>
              )}

              <div className="mt-3 flex justify-end gap-3 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-(--app-border) px-5 py-2.5 text-sm text-(--app-muted) transition hover:bg-(--app-card)"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
                >
                  {saving ? "Creating..." : "Create Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Application Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-(--app-border) bg-(--app-surface) p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-500">
                <AlertTriangle size={20} />
                <h3 className="text-lg font-bold">Delete Application</h3>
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
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-(--app-text)">
                {deleteTarget.applicantName}
              </span>{" "}
              ({deleteTarget.caseNumber})? This will remove all uploaded
              documents, validation fields, and compliance checks.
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
                  setError("");
                  try {
                    await applicationService.remove(deleteTarget.id);
                    setDeleteTarget(null);
                    await fetchApplications();
                  } catch (err) {
                    setError(
                      err.response?.data?.message ||
                        "Unable to delete application.",
                    );
                    setDeleteTarget(null);
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60"
              >
                <Trash2 size={15} />
                {deleting ? "Deleting..." : "Delete Application"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

export default Applications;
