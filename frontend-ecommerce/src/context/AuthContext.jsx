import React, { createContext, useContext, useState } from "react";
import api from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("perunec_store_user");
    try {
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      localStorage.removeItem("perunec_store_user");
      localStorage.removeItem("perunec_store_token");
      return null;
    }
  });

  const saveSession = (response) => {
    localStorage.setItem("perunec_store_token", response.token);
    localStorage.setItem("perunec_store_user", JSON.stringify(response));
    setUser(response);
  };

  const login = async (payload) => {
    const { data } = await api.post("/auth/login", { email: payload.identifier, password: payload.password });
    saveSession(data);
    return data;
  };

  const register = async (payload) => {
    const [firstName, ...lastParts] = payload.fullName.trim().split(" ");
    const { data } = await api.post("/auth/register-client", {
      firstName,
      lastName: lastParts.join(" ") || "Cliente",
      phone: payload.phone,
      dni: payload.dni,
      email: payload.email,
      password: payload.password,
    });
    saveSession(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem("perunec_store_token");
    localStorage.removeItem("perunec_store_user");
    setUser(null);
  };

  const loginWithGoogle = async (idToken) => {
    const { data } = await api.post("/auth/google", { idToken });
    saveSession(data);
    return data;
  };

  const updateUser = (updatedFields) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...updatedFields };
      localStorage.setItem("perunec_store_user", JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loginWithGoogle, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
