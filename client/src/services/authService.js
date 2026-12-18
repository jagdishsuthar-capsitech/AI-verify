import api from "./api.js";

export const authService = {
  getMe: () => api.get("/auth/me").then((r) => r.data),
  login: (data) => api.post("/auth/login", data).then((r) => r.data),
  register: (data) => api.post("/auth/register", data).then((r) => r.data),
  logout: () => api.post("/auth/logout").then((r) => r.data),
  updateProfile: (data) => api.patch("/auth/profile", data).then((r) => r.data),
  deleteProfile: (password) =>
    api.delete("/auth/profile", { data: { password } }).then((r) => r.data),
  changePassword: (data) =>
    api.patch("/auth/change-password", data).then((r) => r.data),
  listUsers: () => api.get("/auth/users").then((r) => r.data),
};
