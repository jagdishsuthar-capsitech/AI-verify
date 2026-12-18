import api from "./api.js";

export const applicationService = {
  getAll: (params) => api.get("/applications", { params }).then((r) => r.data),
  getById: (id) => api.get(`/applications/${id}`).then((r) => r.data),
  create: (data) => api.post("/applications", data).then((r) => r.data),
  update: (id, data) => api.put(`/applications/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/applications/${id}`).then((r) => r.data),
  submitDecision: (id, data) =>
    api.patch(`/applications/${id}/decision`, data).then((r) => r.data),
  assign: (id, assignedToId) =>
    api.patch(`/applications/${id}/assign`, { assignedToId }).then((r) => r.data),
};
