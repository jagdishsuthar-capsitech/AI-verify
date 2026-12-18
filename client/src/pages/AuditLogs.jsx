import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { History, RefreshCw, Search, Shield, ExternalLink } from "lucide-react";

import Layout from "../components/Layout.jsx";
import { auditService } from "../services/auditService.js";

function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await auditService.getAll();
      setLogs(data.logs || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load audit logs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const filteredLogs = logs.filter((log) => {
    if (actionFilter && !log.action?.startsWith(actionFilter)) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        log.action?.toLowerCase().includes(q) ||
        log.summary?.toLowerCase().includes(q) ||
        log.actorName?.toLowerCase().includes(q) ||
        log.eventHash?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <Layout
      title="Audit Trail"
      subtitle="Cryptographically hashed (SHA-256) ledger of all verification, compliance, and decision events."
      actions={
        <button
          type="button"
          onClick={fetchLogs}
          className="flex items-center gap-2 rounded-lg border border-(--app-border) px-4 py-2.5 text-sm transition hover:bg-(--app-card)"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      }
    >
      <div className="mb-6 grid gap-4 rounded-xl border border-(--app-border) bg-(--app-surface) p-4 md:grid-cols-3">
        <div className="flex items-center gap-3 rounded-lg border border-(--app-border) bg-(--app-bg) px-3 md:col-span-2">
          <Search size={18} className="text-(--app-muted)" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by action, summary, actor, or SHA-256 hash..."
            className="w-full bg-transparent py-2.5 text-sm text-(--app-text) outline-none placeholder:text-(--app-muted)"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="w-full rounded-lg border border-(--app-border) bg-(--app-bg) px-3 py-2.5 text-sm text-(--app-text) outline-none focus:border-blue-500"
        >
          <option value="">All Event Categories</option>
          <option value="APPLICATION">Application Events</option>
          <option value="DOCUMENT">Document & AI OCR Events</option>
          <option value="VALIDATION">Validation Events</option>
          <option value="COMPLIANCE">Compliance Events</option>
          <option value="RISK">Risk Scoring Events</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-(--app-border) bg-(--app-surface)">
        <div className="flex items-center justify-between border-b border-(--app-border) p-5">
          <div className="flex items-center gap-2">
            <History size={20} className="text-blue-500" />
            <h3 className="font-semibold">
              Immutable Event Ledger ({filteredLogs.length})
            </h3>
          </div>
        </div>

        {loading ? (
          <p className="p-10 text-center text-blue-500">
            Loading audit trail...
          </p>
        ) : error ? (
          <p className="p-10 text-center text-red-500">{error}</p>
        ) : filteredLogs.length === 0 ? (
          <p className="p-10 text-center text-sm text-(--app-muted)">
            No audit events recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-(--app-border)">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-start justify-between gap-4 p-5 transition hover:bg-(--app-card)/40"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-blue-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-blue-500">
                      {log.action}
                    </span>
                    <span className="text-xs text-(--app-muted)">
                      by {log.actorName} ({log.actorRole})
                    </span>
                  </div>

                  <p className="text-sm font-medium">{log.summary}</p>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-(--app-muted)">
                    <span>
                      {log.createdAt
                        ? new Date(log.createdAt).toLocaleString()
                        : ""}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Shield size={12} className="text-green-500" />
                      {log.eventHash?.slice(0, 16)}...
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {log.applicationId && (
                    <Link
                      to={`/applications/${log.applicationId}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-(--app-border) px-3 py-1.5 text-xs hover:bg-(--app-card)"
                    >
                      <ExternalLink size={13} />
                      Case
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setSelectedLog(
                        selectedLog?.id === log.id ? null : log,
                      )
                    }
                    className="rounded-lg border border-blue-500/30 px-3 py-1.5 text-xs text-blue-500 hover:bg-blue-500/10"
                  >
                    {selectedLog?.id === log.id ? "Hide Payload" : "Inspect"}
                  </button>
                </div>

                {selectedLog?.id === log.id && (
                  <div className="mt-2 w-full rounded-lg border border-(--app-border) bg-(--app-bg) p-4 font-mono text-xs">
                    <p className="mb-2 text-(--app-muted)">
                      SHA-256 Event Hash:{" "}
                      <span className="break-all text-(--app-text)">
                        {log.eventHash}
                      </span>
                    </p>
                    <pre className="overflow-x-auto text-(--app-text)">
                      {JSON.stringify(log.detailsJson || {}, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

export default AuditLogs;
