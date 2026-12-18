import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  FileText,
  Users,
  AlertTriangle,
  CheckCircle,
  ArrowRight,
  Plus,
} from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";

import { dashboardService } from "../services/dashboardService.js";
import { useAuth } from "../context/AuthContext.jsx";
import Layout from "../components/Layout.jsx";
import StatCard from "../components/StatCard.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { formatLabel } from "../utils/formatters.js";

const COLORS = ["#22c55e", "#eab308", "#ef4444"];

function Dashboard() {
  const { user } = useAuth();

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const data = await dashboardService.getAnalytics();
        setAnalytics(data.analytics);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load dashboard data.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const statusData = Object.entries(analytics?.statusDistribution || {}).map(
    ([name, value]) => ({ name, value }),
  );

  const riskData = [
    { name: "Low Risk", value: analytics?.riskDistribution?.LOW || 0 },
    { name: "Medium Risk", value: analytics?.riskDistribution?.MEDIUM || 0 },
    { name: "High Risk", value: analytics?.riskDistribution?.HIGH || 0 },
  ];

  const recentApplications = analytics?.recentApplications || [];
  const panelClass =
    "rounded-xl border border-(--app-border) bg-(--app-surface) p-5";

  return (
    <Layout
      title="Dashboard Overview"
      subtitle={`Welcome back, ${user?.name || "User"}.`}
      actions={
        <Link
          to="/applications"
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
        >
          <Plus size={17} />
          Manage Applications
        </Link>
      }
    >
      {loading ? (
        <div className="py-20 text-center text-blue-500">
          Loading dashboard...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-500">
          {error}
        </div>
      ) : (
        <>
          {/* Statistics */}
          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Applications"
              value={analytics?.totalApplications ?? 0}
              subtitle="Applications received"
              icon={FileText}
              color="bg-blue-500/10 text-blue-500"
            />

            <StatCard
              title="Average Trust Score"
              value={
                analytics?.averageTrustScore != null
                  ? `${Math.round(analytics.averageTrustScore)}%`
                  : "N/A"
              }
              subtitle={`${analytics?.scoredApplications ?? 0} scored applications`}
              icon={ShieldCheck}
              color="bg-green-500/10 text-green-500"
            />

            <StatCard
              title="Needs Attention"
              value={analytics?.attentionCount ?? 0}
              subtitle="High-risk or pending review"
              icon={AlertTriangle}
              color="bg-yellow-500/10 text-yellow-500"
            />

            <StatCard
              title="Recent Applications"
              value={recentApplications.length}
              subtitle="Latest five applications"
              icon={Users}
              color="bg-purple-500/10 text-purple-500"
            />
          </section>

          {/* Charts */}
          <section className="mt-8 grid gap-5 xl:grid-cols-2">
            <div className={panelClass}>
              <h3 className="mb-5 font-semibold">Risk Distribution</h3>

              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={riskData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label
                    >
                      {riskData.map((entry, index) => (
                        <Cell key={entry.name} fill={COLORS[index]} />
                      ))}
                    </Pie>

                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--app-surface)",
                        border: "1px solid var(--app-border)",
                        borderRadius: "8px",
                        color: "var(--app-text)",
                      }}
                    />

                    <Legend
                      wrapperStyle={{
                        color: "var(--app-text)",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={panelClass}>
              <h3 className="mb-5 font-semibold">Application Status</h3>

              {statusData.length > 0 ? (
                <div className="space-y-5 pt-3">
                  {statusData.map((item) => (
                    <div key={item.name}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="text-(--app-muted)">
                          {formatLabel(item.name)}
                        </span>

                        <span>{item.value}</span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-(--app-card)">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all"
                          style={{
                            width: `${
                              analytics.totalApplications > 0
                                ? (item.value / analytics.totalApplications) *
                                  100
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-16 text-center text-sm text-(--app-muted)">
                  No application status data available.
                </p>
              )}
            </div>
          </section>

          {/* Recent Applications */}
          <section className="mt-8 overflow-hidden rounded-xl border border-(--app-border) bg-(--app-surface)">
            <div className="flex items-center justify-between border-b border-(--app-border) p-5">
              <div>
                <h3 className="font-semibold">Recent Applications</h3>
                <span className="text-xs text-(--app-muted)">
                  Latest 5 records
                </span>
              </div>

              <Link
                to="/applications"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-500 hover:text-blue-400"
              >
                View All
                <ArrowRight size={14} />
              </Link>
            </div>

            {recentApplications.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-(--app-card) text-xs uppercase text-(--app-muted)">
                    <tr>
                      <th className="px-5 py-4">Applicant</th>
                      <th className="px-5 py-4">Case Number</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Risk Tier</th>
                      <th className="px-5 py-4">Trust Score</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentApplications.map((application) => (
                      <tr
                        key={application.id}
                        className="border-t border-(--app-border) transition hover:bg-(--app-card)/50"
                      >
                        <td className="px-5 py-4 font-medium">
                          <Link
                            to={`/applications/${application.id}`}
                            className="text-blue-500 hover:underline"
                          >
                            {application.applicantName}
                          </Link>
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
                            : "N/A"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center">
                <CheckCircle
                  size={32}
                  className="mx-auto mb-3 text-(--app-muted)"
                />

                <p className="text-sm text-(--app-muted)">
                  No applications available yet.
                </p>
              </div>
            )}
          </section>
        </>
      )}
    </Layout>
  );
}

export default Dashboard;
