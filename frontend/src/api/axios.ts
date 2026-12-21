
import axios, {
  type InternalAxiosRequestConfig,
} from "axios";

const baseURL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000/api/";

const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request yang tidak memerlukan JWT.
const publicEndpoints = [
  "accounts/register/",
  "accounts/login/",
  "accounts/token/refresh/",
];

api.interceptors.request.use(
  (config) => {
    const url = (config.url ?? "").replace(/^\/+/, "");
    const method = (config.method ?? "get").toLowerCase();

    const isPublicAuthEndpoint = publicEndpoints.some(
      (endpoint) =>
        url === endpoint || url.startsWith(endpoint)
    );

    const isPublicGuide =
      method === "get" &&
      (
        url === "guides/" ||
        url === "guides/research-materials/"
      );

    if (isPublicAuthEndpoint || isPublicGuide) {
      delete config.headers.Authorization;
      return config;
    }

    const accessToken = localStorage.getItem("access_token");

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    } else {
      delete config.headers.Authorization;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Menyimpan satu proses refresh agar beberapa request
// yang gagal bersamaan tidak memperbarui token berkali-kali.
let refreshPromise: Promise<string> | null = null;

interface RefreshResponse {
  access: string;
}

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest =
      error.config as RetryConfig | undefined;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const requestUrl = originalRequest.url ?? "";

    const isRefreshRequest = requestUrl.includes(
      "accounts/token/refresh/"
    );

    const isLoginRequest = requestUrl.includes(
      "accounts/login/"
    );

    const isRegisterRequest = requestUrl.includes(
      "accounts/register/"
    );

    // Refresh hanya dilakukan untuk request privat
    // yang ditolak karena autentikasi.
    if (
      status !== 401 ||
      originalRequest._retry ||
      isRefreshRequest ||
      isLoginRequest ||
      isRegisterRequest
    ) {
      return Promise.reject(error);
    }

    const refreshToken =
      localStorage.getItem("refresh_token");

    if (!refreshToken) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");

      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = axios
          .post<RefreshResponse>(
            `${baseURL}accounts/token/refresh/`,
            {
              refresh: refreshToken,
            },
            {
              headers: {
                "Content-Type": "application/json",
              },
            }
          )
          .then((response) => {
            const newAccessToken = response.data.access;

            localStorage.setItem(
              "access_token",
              newAccessToken
            );

            return newAccessToken;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const newAccessToken = await refreshPromise;

      originalRequest.headers.Authorization =
        `Bearer ${newAccessToken}`;

      return api(originalRequest);

    } catch (refreshError) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");

      // Jangan menghapus data profil pengguna di sini.
      // Penanganan logout dilakukan oleh aplikasi.

      return Promise.reject(refreshError);
    }
  }
);

export default api;