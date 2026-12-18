import api from "./api.js";

export const auditService = {
  getAll: () => api.get("/audit").then((r) => r.data),
  getByApplication: (applicationId) =>
    api.get(`/audit/application/${applicationId}`).then((r) => r.data),
  getById: (logId) => api.get(`/audit/${logId}`).then((r) => r.data),
};
