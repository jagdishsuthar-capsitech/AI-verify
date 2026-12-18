import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  Eye,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Layout from "../components/Layout.jsx";
import StatCard from "../components/StatCard.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { dashboardService } from "../services/dashboardService.js";
import { riskService } from "../services/riskService.js";

const TIER_COLORS = {
  "Low Risk": "#22c55e",
  "Medium Risk": "#eab308",
  "High Risk": "#ef4444",
};

function RiskAnalysis() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [calculatingId, setCalculatingId] = useState(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await dashboardService.getAnalytics();
      setAnalytics(data.analytics);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load risk analysis data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleRecalculate = async (applicationId) => {
    setCalculatingId(applicationId);
    setActionMessage("");
    try {
      const result = await riskService.calculate(applicationId);
      setActionMessage(
        `Updated trust score: ${result.scores?.trustScore}% (${result.scores?.riskTier} risk).`,
      );
      await fetchAnalytics();
    } catch (err) {
      setActionMessage(
        err.response?.data?.message ||
          "Cannot calculate risk yet—verify documents or checks on this case first.",
      );
    } finally {
      setCalculatingId(null);
    }
  };

  const chartData = [
    { name: "Low Risk", count: analytics?.riskDistribution?.LOW || 0 },
    { name: "Medium Risk", count: analytics?.riskDistribution?.MEDIUM || 0 },
    { name: "High Risk", count: analytics?.riskDistribution?.HIGH || 0 },
  ];

  const attentionApps = analytics?.attentionApplications || [];

  return (
    <Layout
      title="Risk Analysis"
      subtitle="Portfolio risk posture, trust scoring weights, and high-priority review queue."
      actions={
        <button
          type="button"
          onClick={fetchAnalytics}
          className="flex items-center gap-2 rounded-lg border border-(--app-border) px-4 py-2.5 text-sm transition hover:bg-(--app-card)"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      }
    >
      {actionMessage && (
        <div className="mb-6 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4 text-sm text-blue-600 dark:text-blue-300">
          {actionMessage}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-blue-500">
          Loading risk metrics...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-500">
          {error}
        </div>
      ) : (
        <>
          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Portfolio Trust Avg"
              value={`${analytics?.averageTrustScore ?? 0}%`}
              subtitle={`Across ${analytics?.scoredApplications ?? 0} applications`}
              icon={TrendingUp}
              color="bg-blue-500/10 text-blue-500"
            />
            <StatCard
              title="High Risk Cases"
              value={analytics?.riskDistribution?.HIGH || 0}
              subtitle="Trust score below 60%"
              icon={AlertTriangle}
              color="bg-red-500/10 text-red-500"
            />
            <StatCard
              title="Low Risk Cases"
              value={analytics?.riskDistribution?.LOW || 0}
              subtitle="Trust score 80% or higher"
              icon={ShieldCheck}
              color="bg-green-500/10 text-green-500"
            />
            <StatCard
              title="Attention Queue"
              value={analytics?.attentionCount || 0}
              subtitle="High risk or pending review"
              icon={Activity}
              color="bg-yellow-500/10 text-yellow-500"
            />
          </section>

          <section className="mt-8 grid gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-(--app-border) bg-(--app-surface) p-5 lg:col-span-2">
              <h3 className="mb-4 font-semibold">Risk Tier Breakdown</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--app-border)"
                    />
                    <XAxis dataKey="name" stroke="var(--app-muted)" />
                    <YAxis allowDecimals={false} stroke="var(--app-muted)" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--app-surface)",
                        border: "1px solid var(--app-border)",
                        borderRadius: "8px",
                        color: "var(--app-text)",
                      }}
                    />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={TIER_COLORS[entry.name]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-(--app-border) bg-(--app-surface) p-5">
              <h3 className="mb-4 font-semibold">Scoring Model Weights</h3>
              <div className="space-y-4 text-sm">
                <div className="rounded-lg border border-(--app-border) bg-(--app-bg) p-4">
                  <div className="flex justify-between font-medium">
                    <span>Document Authenticity</span>
                    <span className="text-blue-500">35%</span>
                  </div>
                  <p className="mt-1 text-xs text-(--app-muted)">
                    AI OCR, file magic-byte signatures, and reviewer forensic
                    checks.
                  </p>
                </div>

                <div className="rounded-lg border border-(--app-border) bg-(--app-bg) p-4">
                  <div className="flex justify-between font-medium">
                    <span>Cross-Field Validation</span>
                    <span className="text-blue-500">35%</span>
                  </div>
                  <p className="mt-1 text-xs text-(--app-muted)">
                    Match rate between applicant inputs and extracted document
                    entities.
                  </p>
                </div>

                <div className="rounded-lg border border-(--app-border) bg-(--app-bg) p-4">
                  <div className="flex justify-between font-medium">
                    <span>Compliance Checks</span>
                    <span className="text-blue-500">30%</span>
                  </div>
                  <p className="mt-1 text-xs text-(--app-muted)">
                    Automated and overridden AML, KYC, GDPR, and FATF rules.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Attention Queue */}
          <section className="mt-8 overflow-hidden rounded-xl border border-(--app-border) bg-(--app-surface)">
            <div className="border-b border-(--app-border) p-5">
              <h3 className="font-semibold">
                Cases Requiring Attention ({attentionApps.length})
              </h3>
            </div>

            {attentionApps.length === 0 ? (
              <p className="p-10 text-center text-sm text-(--app-muted)">
                No high-risk or pending applications in queue.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-(--app-card) text-xs uppercase text-(--app-muted)">
                    <tr>
                      <th className="px-5 py-4">Applicant</th>
                      <th className="px-5 py-4">Case Number</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Risk Tier</th>
                      <th className="px-5 py-4">Trust Score</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attentionApps.map((app) => (
                      <tr
                        key={app.id}
                        className="border-t border-(--app-border) transition hover:bg-(--app-card)/50"
                      >
                        <td className="px-5 py-4 font-medium">
                          {app.applicantName}
                        </td>
                        <td className="px-5 py-4 text-(--app-muted)">
                          {app.caseNumber}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={app.status} />
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={app.riskTier} />
                        </td>
                        <td className="px-5 py-4 font-semibold">
                          {app.trustScore ?? 0}%
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleRecalculate(app.id)}
                              disabled={calculatingId === app.id}
                              className="rounded-lg border border-blue-500/30 px-3 py-1.5 text-xs font-medium text-blue-500 hover:bg-blue-500/10 disabled:opacity-50"
                            >
                              {calculatingId === app.id
                                ? "Calculating..."
                                : "Recalculate"}
                            </button>
                            <Link
                              to={`/applications/${app.id}`}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-(--app-text) hover:text-blue-500"
                            >
                              <Eye size={14} />
                              Inspect
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </Layout>
  );
}

export default RiskAnalysis;
