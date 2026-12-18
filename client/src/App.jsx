import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Applications from "./pages/Applications.jsx";
import ApplicationDetails from "./pages/ApplicationDetails.jsx";
import Compliance from "./pages/Compliance.jsx";
import RiskAnalysis from "./pages/RiskAnalysis.jsx";
import AuditLogs from "./pages/AuditLogs.jsx";
import SettingsPage from "./pages/Settings.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

function App() {
  return (
    <Routes>
      {/* Default route */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/applications" element={<Applications />} />
        <Route path="/applications/:id" element={<ApplicationDetails />} />
        <Route path="/compliance" element={<Compliance />} />
        <Route path="/risk-analysis" element={<RiskAnalysis />} />
        <Route path="/audit-logs" element={<AuditLogs />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      {/* Page not found */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
