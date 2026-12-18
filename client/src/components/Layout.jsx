import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  LayoutDashboard,
  FileText,
  ClipboardCheck,
  Activity,
  History,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";

const navItems = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/applications", label: "Applications", icon: FileText },
  { to: "/compliance", label: "Compliance", icon: ClipboardCheck },
  { to: "/risk-analysis", label: "Risk Analysis", icon: Activity },
  { to: "/audit-logs", label: "Audit Trail", icon: History },
  { to: "/settings", label: "Settings", icon: Settings },
];

function Layout({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-(--app-bg) text-(--app-text) md:flex">
      {/* Mobile Header */}
      <div className="flex items-center justify-between border-b border-(--app-border) bg-(--app-surface) px-4 py-3 md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-blue-600 p-1.5 text-white">
            <ShieldCheck size={20} />
          </div>
          <span className="font-bold">VeriLedger AI</span>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="rounded-lg border border-(--app-border) p-2 text-(--app-muted) hover:bg-(--app-card)"
          aria-label="Toggle Menu"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? "block" : "hidden"
        } w-full border-b border-(--app-border) bg-(--app-surface) p-5 md:flex md:min-h-screen md:w-64 md:shrink-0 md:flex-col md:border-b-0 md:border-r`}
      >
        <div className="mb-8 hidden items-center gap-3 md:flex">
          <div className="rounded-lg bg-blue-600 p-2 text-white">
            <ShieldCheck size={24} />
          </div>

          <div>
            <h1 className="text-lg font-bold leading-tight">VeriLedger AI</h1>
            <p className="text-xs text-(--app-muted)">Compliance Platform</p>
          </div>
        </div>

        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-(--app-muted)">
          Main Menu
        </p>

        <nav className="flex-1 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${
                    isActive
                      ? "bg-blue-500/10 font-medium text-blue-500"
                      : "text-(--app-muted) hover:bg-(--app-card) hover:text-(--app-text)"
                  }`
                }
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-(--app-border) pt-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl border border-(--app-border) bg-(--app-bg) p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {user?.name || "Reviewer"}
              </p>
              <p className="truncate text-xs text-(--app-muted)">
                {user?.title || user?.role || "Compliance Analyst"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm text-red-500 transition hover:bg-red-500/10"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-5 md:p-8">
        {(title || actions) && (
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              {title && <h2 className="text-2xl font-bold md:text-3xl">{title}</h2>}
              {subtitle && (
                <p className="mt-1 text-sm text-(--app-muted)">{subtitle}</p>
              )}
            </div>

            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
          </header>
        )}

        {children}
      </main>
    </div>
  );
}

export default Layout;
