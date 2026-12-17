import { API_URL } from "../services/api";

export const getImageUrl = (path) => {
  if (!path) {
    return "https://via.placeholder.com/600x400";
  }

  if (path.startsWith("http")) {
    return path;
  }

  return encodeURI(`${API_URL}${path}`);
};