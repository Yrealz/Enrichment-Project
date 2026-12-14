import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    "http://127.0.0.1:8000/api/",

  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const url = config.url ?? "";
    const method = (config.method ?? "get").toLowerCase();

    // Endpoint publik tidak membutuhkan Authorization.
    const isPublicGuide =
      method === "get" &&
      (
        url === "guides/" ||
        url.endsWith("/guides/") ||
        url === "guides/research-materials/" ||
        url.endsWith("/guides/research-materials/")
      );

    if (isPublicGuide) {
      delete config.headers.Authorization;
      return config;
    }

    // Endpoint admin dan endpoint privat menggunakan JWT.
    const token = localStorage.getItem("access_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;