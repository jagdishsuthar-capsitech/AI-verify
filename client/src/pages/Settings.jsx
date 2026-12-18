import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Shield,
  Bell,
  Palette,
  Save,
  Loader2,
  Eye,
  EyeOff,
  Trash2,
  AlertTriangle,
  X,
} from "lucide-react";

import Layout from "../components/Layout.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";
import { authService } from "../services/authService.js";
import { useTheme } from "../context/ThemeContext.jsx";

function SettingsPage() {
  const { user, updateUser, deleteAccount } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("profile");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deletingProfile, setDeletingProfile] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    title: user?.title || "Compliance Analyst",
  });

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || "",
        email: user.email || "",
        title: user.title || "Compliance Analyst",
      });
    }
  }, [user]);

  const [password, setPassword] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [notificationPreferences, setNotificationPreferences] = useState({
    applicationUpdates: true,
    documentAlerts: true,
    complianceAlerts: true,
    riskAlerts: true,
    emailNotifications: true,
  });

  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsSaving, setNotificationsSaving] = useState(false);

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "security", label: "Security", icon: Shield },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "appearance", label: "Appearance", icon: Palette },
  ];

  const notificationOptions = [
    {
      id: "applicationUpdates",
      title: "Application Status Updates",
      description: "Get notified when an application status changes.",
    },
    {
      id: "documentAlerts",
      title: "Document Verification Alerts",
      description: "Receive alerts when documents are verified or rejected.",
    },
    {
      id: "complianceAlerts",
      title: "Compliance Evaluation Alerts",
      description: "Get notified about compliance evaluation results.",
    },
    {
      id: "riskAlerts",
      title: "Risk Assessment Alerts",
      description: "Receive alerts when an application's risk score changes.",
    },
    {
      id: "emailNotifications",
      title: "Email Notifications",
      description: "Receive notification updates through your email.",
    },
  ];

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const data = await authService.updateProfile({
        name: profile.name,
        title: profile.title,
      });

      const updatedUser = data.user;
      updateUser(updatedUser);

      setMessage({
        type: "success",
        text: "Profile updated successfully!",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to update profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMessage(null);

    if (password.newPassword.length < 8) {
      setMessage({
        type: "error",
        text: "New password must contain at least 8 characters.",
      });
      return;
    }

    if (password.newPassword !== password.confirmPassword) {
      setMessage({
        type: "error",
        text: "New passwords do not match.",
      });
      return;
    }

    if (password.currentPassword === password.newPassword) {
      setMessage({
        type: "error",
        text: "New password must be different from current password.",
      });
      return;
    }

    setSaving(true);

    try {
      const data = await authService.changePassword(password);

      setPassword({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setMessage({
        type: "success",
        text: data.message || "Password changed successfully!",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to change password.",
      });
    } finally {
      setSaving(false);
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPassword((previous) => ({
      ...previous,
      [field]: !previous[field],
    }));
  };

  const renderPasswordField = (label, field, visibilityKey) => (
    <div>
      <label className="mb-2 block text-sm text-(--app-muted)">{label}</label>

      <div className="relative">
        <input
          type={showPassword[visibilityKey] ? "text" : "password"}
          value={password[field]}
          onChange={(e) =>
            setPassword((previous) => ({
              ...previous,
              [field]: e.target.value,
            }))
          }
          className="w-full rounded-lg border border-(--app-border) bg-(--app-bg) px-4 py-3 pr-12 text-(--app-text) outline-none focus:border-blue-500"
          required
          autoComplete="new-password"
        />

        <button
          type="button"
          onClick={() => togglePasswordVisibility(visibilityKey)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-(--app-muted) hover:text-(--app-text)"
        >
          {showPassword[visibilityKey] ? (
            <EyeOff size={19} />
          ) : (
            <Eye size={19} />
          )}
        </button>
      </div>
    </div>
  );

  const fetchNotificationPreferences = async () => {
    setNotificationsLoading(true);

    try {
      const response = await api.get("/notifications");
      const preferences = response.data.preferences;

      setNotificationPreferences({
        applicationUpdates: preferences.applicationUpdates,
        documentAlerts: preferences.documentAlerts,
        complianceAlerts: preferences.complianceAlerts,
        riskAlerts: preferences.riskAlerts,
        emailNotifications: preferences.emailNotifications,
      });

      setTheme(preferences.theme || "system");
    } catch {
      setMessage({
        type: "error",
        text: "Unable to load notification preferences.",
      });
    } finally {
      setNotificationsLoading(false);
    }
  };

  const handlePreferenceSave = async () => {
    setNotificationsSaving(true);
    setMessage(null);

    try {
      const response = await api.patch("/notifications", {
        ...notificationPreferences,
        theme,
      });

      const preferences = response.data.preferences;

      setNotificationPreferences({
        applicationUpdates: preferences.applicationUpdates,
        documentAlerts: preferences.documentAlerts,
        complianceAlerts: preferences.complianceAlerts,
        riskAlerts: preferences.riskAlerts,
        emailNotifications: preferences.emailNotifications,
      });

      setTheme(preferences.theme || "system");

      setMessage({
        type: "success",
        text: "Preferences saved successfully!",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to save preferences.",
      });
    } finally {
      setNotificationsSaving(false);
    }
  };

  useEffect(() => {
    if (activeTab === "notifications" || activeTab === "appearance") {
      fetchNotificationPreferences();
    }
  }, [activeTab]);

  const messageClass =
    message?.type === "success" ? "text-green-500" : "text-red-500";

  const inputClass =
    "w-full rounded-lg border border-(--app-border) bg-(--app-bg) px-4 py-3 text-(--app-text) outline-none focus:border-blue-500";

  return (
    <Layout
      title="Settings"
      subtitle="Manage your account, security, alerts, and workspace appearance."
    >
      <div className="grid gap-6 md:grid-cols-[240px_1fr]">
        {/* Tabs Sidebar */}
        <aside className="h-fit rounded-xl border border-(--app-border) bg-(--app-surface) p-3">
          <div className="mb-4 flex items-center gap-3 border-b border-(--app-border) p-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-lg font-bold text-white">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {user?.name || "User"}
              </p>
              <p className="truncate text-xs text-(--app-muted)">
                {user?.email || ""}
              </p>
            </div>
          </div>

          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMessage(null);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${
                    activeTab === tab.id
                      ? "bg-blue-600/15 font-medium text-blue-500"
                      : "text-(--app-muted) hover:bg-(--app-card) hover:text-(--app-text)"
                  }`}
                >
                  <Icon size={18} />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="rounded-xl border border-(--app-border) bg-(--app-surface) p-5 md:p-7">
          {activeTab === "profile" && (
            <>
              <div className="mb-6">
                <h3 className="text-lg font-semibold">Profile Settings</h3>
                <p className="mt-1 text-sm text-(--app-muted)">
                  Manage your personal account information.
                </p>
              </div>

              <form onSubmit={handleProfileSave} className="max-w-xl space-y-5">
                <div>
                  <label className="mb-2 block text-sm text-(--app-muted)">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) =>
                      setProfile({ ...profile, name: e.target.value })
                    }
                    maxLength={100}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-(--app-muted)">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className={`${inputClass} cursor-not-allowed opacity-60`}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-(--app-muted)">
                    Job Title
                  </label>
                  <input
                    type="text"
                    value={profile.title}
                    onChange={(e) =>
                      setProfile({ ...profile, title: e.target.value })
                    }
                    maxLength={100}
                    className={inputClass}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Save size={17} />
                  )}
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                {message && <p className={messageClass}>{message.text}</p>}
              </form>

              {/* Danger Zone: Delete Profile */}
              <div className="mt-10 max-w-xl rounded-xl border border-red-500/30 bg-red-500/5 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h4 className="flex items-center gap-2 text-sm font-semibold text-red-500">
                      <AlertTriangle size={17} />
                      Danger Zone
                    </h4>
                    <p className="mt-1 text-xs text-(--app-muted)">
                      Permanently delete your reviewer profile, active sessions,
                      and notification preferences. This action cannot be undone.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDeletePassword("");
                      setDeleteError("");
                      setShowDeleteModal(true);
                    }}
                    className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-600/10 px-4 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-600 hover:text-white"
                  >
                    <Trash2 size={15} />
                    Delete Profile
                  </button>
                </div>
              </div>
            </>
          )}

          {activeTab === "security" && (
            <>
              <div className="mb-6">
                <h3 className="text-lg font-semibold">Security Settings</h3>
                <p className="mt-1 text-sm text-(--app-muted)">
                  Update your password to keep your account secure.
                </p>
              </div>

              <form
                onSubmit={handlePasswordChange}
                className="max-w-xl space-y-5"
              >
                {renderPasswordField(
                  "Current Password",
                  "currentPassword",
                  "current",
                )}
                {renderPasswordField("New Password", "newPassword", "new")}
                {renderPasswordField(
                  "Confirm New Password",
                  "confirmPassword",
                  "confirm",
                )}

                <p className="text-xs text-(--app-muted)">
                  Your new password must contain at least 8 characters.
                </p>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Shield size={17} />
                  )}
                  {saving ? "Updating..." : "Change Password"}
                </button>

                {message && <p className={messageClass}>{message.text}</p>}
              </form>

              {/* Danger Zone: Delete Profile */}
              <div className="mt-10 max-w-xl rounded-xl border border-red-500/30 bg-red-500/5 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h4 className="flex items-center gap-2 text-sm font-semibold text-red-500">
                      <AlertTriangle size={17} />
                      Danger Zone
                    </h4>
                    <p className="mt-1 text-xs text-(--app-muted)">
                      Permanently delete your reviewer profile, active sessions,
                      and notification preferences. This action cannot be undone.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDeletePassword("");
                      setDeleteError("");
                      setShowDeleteModal(true);
                    }}
                    className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-600/10 px-4 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-600 hover:text-white"
                  >
                    <Trash2 size={15} />
                    Delete Profile
                  </button>
                </div>
              </div>
            </>
          )}

          {activeTab === "notifications" && (
            <div>
              <div className="mb-6">
                <h3 className="text-lg font-semibold">Notification Settings</h3>
                <p className="mt-1 text-sm text-(--app-muted)">
                  Choose which alerts you want to receive.
                </p>
              </div>

              {notificationsLoading ? (
                <div className="flex items-center gap-2 py-8 text-(--app-muted)">
                  <Loader2 className="animate-spin" size={20} />
                  Loading preferences...
                </div>
              ) : (
                <div className="max-w-2xl space-y-5">
                  {notificationOptions.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 rounded-xl border border-(--app-border) bg-(--app-bg) p-4"
                    >
                      <div>
                        <h4 className="text-sm font-semibold">{item.title}</h4>
                        <p className="mt-1 text-xs text-(--app-muted)">
                          {item.description}
                        </p>
                      </div>

                      <input
                        type="checkbox"
                        checked={notificationPreferences[item.id]}
                        onChange={(e) =>
                          setNotificationPreferences((previous) => ({
                            ...previous,
                            [item.id]: e.target.checked,
                          }))
                        }
                        className="h-5 w-5 cursor-pointer accent-blue-500"
                      />
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={handlePreferenceSave}
                    disabled={notificationsSaving}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                  >
                    {notificationsSaving ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Save size={17} />
                    )}
                    {notificationsSaving ? "Saving..." : "Save Preferences"}
                  </button>
                </div>
              )}

              {message && (
                <p className={`mt-5 text-sm ${messageClass}`}>
                  {message.text}
                </p>
              )}
            </div>
          )}

          {activeTab === "appearance" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold">Appearance Settings</h3>
                <p className="mt-1 text-sm text-(--app-muted)">
                  Customize how VeriLedger AI looks on your device.
                </p>
              </div>

              {notificationsLoading ? (
                <div className="flex items-center gap-2 py-8 text-(--app-muted)">
                  <Loader2 className="animate-spin" size={20} />
                  Loading appearance preferences...
                </div>
              ) : (
                <>
                  <div>
                    <label className="mb-3 block text-sm font-medium text-(--app-muted)">
                      Choose Theme
                    </label>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      {[
                        { id: "light", label: "Light", icon: "☀️" },
                        { id: "dark", label: "Dark", icon: "🌙" },
                        { id: "system", label: "System Default", icon: "💻" },
                      ].map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setTheme(option.id)}
                          className={`rounded-xl border p-5 text-left transition ${
                            theme === option.id
                              ? "border-blue-500 bg-blue-500/10"
                              : "border-(--app-border) bg-(--app-bg) hover:border-blue-400"
                          }`}
                        >
                          <span className="text-2xl">{option.icon}</span>
                          <p className="mt-3 font-medium">{option.label}</p>
                          <p className="mt-1 text-xs text-(--app-muted)">
                            {theme === option.id
                              ? "Selected"
                              : "Select this theme"}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handlePreferenceSave}
                    disabled={notificationsSaving}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                  >
                    {notificationsSaving ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Save size={17} />
                    )}
                    {notificationsSaving ? "Saving..." : "Save Appearance"}
                  </button>
                </>
              )}

              {message && (
                <p className={`text-sm ${messageClass}`}>{message.text}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Confirm Delete Profile Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-(--app-border) bg-(--app-surface) p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-500">
                <AlertTriangle size={20} />
                <h3 className="text-lg font-bold">Delete Profile</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="rounded-lg p-1.5 text-(--app-muted) hover:bg-(--app-card)"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mb-4 text-sm text-(--app-muted)">
              Enter your current password to permanently delete your account (
              <span className="font-medium text-(--app-text)">{user?.email}</span>
              ).
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setDeleteError("");
                setDeletingProfile(true);
                try {
                  await deleteAccount(deletePassword);
                  navigate("/login", { replace: true });
                } catch (err) {
                  setDeleteError(
                    err.response?.data?.message || "Unable to delete profile.",
                  );
                } finally {
                  setDeletingProfile(false);
                }
              }}
              className="space-y-4"
            >
              <input
                type="password"
                required
                placeholder="Enter your current password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className={inputClass}
              />

              {deleteError && (
                <p className="rounded-lg bg-red-500/10 p-3 text-xs text-red-500">
                  {deleteError}
                </p>
              )}

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="rounded-lg border border-(--app-border) px-4 py-2 text-sm text-(--app-muted) hover:bg-(--app-card)"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deletingProfile}
                  className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60"
                >
                  {deletingProfile ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Trash2 size={15} />
                  )}
                  {deletingProfile ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}

export default SettingsPage;
