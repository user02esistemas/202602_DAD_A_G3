import axios from "axios";

export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8080") || window.location.origin;

const api = axios.create({
  baseURL: `${API_URL}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("perunec_store_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers["Bypass-Tunnel-Reminder"] = "true";
  return config;
});

export function imageUrl(path) {
  if (!path) {
    return null;
  }
  if (path.startsWith("http")) {
    return path;
  }
  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

export default api;
