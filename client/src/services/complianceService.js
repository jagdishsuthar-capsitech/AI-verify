import api from "./api.js";

export const complianceService = {
  getRules: () => api.get("/compliance/rules").then((r) => r.data),
  createRule: (payload) =>
    api.post("/compliance/rules", payload).then((r) => r.data),
  updateRule: (ruleId, payload) =>
    api.patch(`/compliance/rules/${ruleId}`, payload).then((r) => r.data),
  deleteRule: (ruleId) =>
    api.delete(`/compliance/rules/${ruleId}`).then((r) => r.data),
  seedRules: () => api.post("/compliance/rules/seed").then((r) => r.data),
  evaluateApplication: (applicationId) =>
    api.post(`/compliance/${applicationId}/evaluate`).then((r) => r.data),
  getApplicationChecks: (applicationId) =>
    api.get(`/compliance/${applicationId}/checks`).then((r) => r.data),
  createCheck: (applicationId, payload) =>
    api.post(`/compliance/${applicationId}/checks`, payload).then((r) => r.data),
  updateCheck: (checkId, payload) =>
    api.patch(`/compliance/checks/${checkId}`, payload).then((r) => r.data),
};
