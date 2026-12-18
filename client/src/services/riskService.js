import api from "./api.js";

export const riskService = {
  calculate: (applicationId) =>
    api.post(`/risk/${applicationId}/calculate`).then((r) => r.data),
};
