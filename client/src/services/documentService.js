import api, { API_BASE_URL } from "./api.js";

export const documentService = {
  getByApplication: (applicationId) =>
    api.get(`/documents/${applicationId}`).then((r) => r.data),
  upload: (applicationId, formData) =>
    api.post(`/documents/${applicationId}`, formData).then((r) => r.data),
  verify: (documentId, payload) =>
    api.patch(`/documents/verify/${documentId}`, payload).then((r) => r.data),
  analyzeWithAI: (documentId) =>
    api.post(`/documents/analyze/${documentId}`).then((r) => r.data),
  remove: (documentId) =>
    api.delete(`/documents/${documentId}`).then((r) => r.data),
  getFileUrl: (documentId) => `${API_BASE_URL}/documents/file/${documentId}`,
};
