const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:8080";

export const getImageUrl = (path) => {
  if (!path) {
    return "https://via.placeholder.com/600x400";
  }

  if (path.startsWith("http")) {
    return path;
  }

  return encodeURI(`${API_URL}${path}`);
};