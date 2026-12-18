import api from "./api.js";

export const validationService = {
  getByApplication: (applicationId) =>
    api.get(`/validation/${applicationId}`).then((r) => r.data),
  create: (applicationId, payload) =>
    api.post(`/validation/${applicationId}`, payload).then((r) => r.data),
  updateField: (fieldId, payload) =>
    api.patch(`/validation/field/${fieldId}`, payload).then((r) => r.data),
  deleteField: (fieldId) =>
    api.delete(`/validation/field/${fieldId}`).then((r) => r.data),
};
