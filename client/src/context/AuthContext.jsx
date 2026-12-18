import { createContext, useContext, useEffect, useState } from "react";

import api from "../services/api.js";
import { useTheme } from "./ThemeContext.jsx";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const { setTheme } = useTheme();

  // Load saved theme preference
  const loadUserTheme = async () => {
    try {
      const response = await api.get("/notifications");

      const savedTheme = response.data.preferences?.theme || "system";

      setTheme(savedTheme);
    } catch (error) {
      console.error("Unable to load saved theme:", error);
      setTheme("system");
    }
  };

  // Check whether a valid session already exists
  const refreshUser = async () => {
    try {
      const response = await api.get("/auth/me");

      const currentUser = response.data.user || null;

      setUser(currentUser);

      if (currentUser) {
        await loadUserTheme();
      } 

      return currentUser;
    } catch {
      setUser(null);
      setTheme("system");
      return null;
    }
  };

  // Update user information in global state
  const updateUser = (updatedUser) => {
    setUser((currentUser) => ({
      ...currentUser,
      ...updatedUser,
    }));
  };

  // Check session when application starts
  useEffect(() => {
    const checkSession = async () => {
      await refreshUser();
      setLoading(false);
    };

    checkSession();
  }, []);

  // Login
  const login = async (formData) => {
    await api.post("/auth/login", formData);
    return await refreshUser();
  };

  // Register
  const register = async (formData) => {
    await api.post("/auth/register", formData);
    return await refreshUser();
  };

  // Logout
  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setUser(null);
      
    }
  };

  // Delete account/profile
  const deleteAccount = async (password) => {
    await api.delete("/auth/profile", { data: { password } });
    setUser(null);
    setTheme("system");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        deleteAccount,
        refreshUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
