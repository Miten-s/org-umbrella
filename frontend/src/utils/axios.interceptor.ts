import { toast } from "@/lib/toast";
import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from "axios";
import { AUTH_TOKEN_KEY } from "./common.constants";
import { getErrorMessage } from "./error.utils";
import {
  ACCOUNT_INACTIVE_MESSAGE,
  endInactiveSession,
  hasStoredToken
} from "./inactiveSession";

// Exported so `getImageUrl` (utils.service.ts) derives attachment URLs from
// this same value instead of re-declaring it — one env var to change for a
// production deploy, not two things that can drift apart.
export const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/auth/v1/api";

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: false
});

// Track refresh state and queue
let isRefreshing = false;
let failedQueue: {
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}[] = [];

const processQueue = (error: AxiosError | null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve();
  });
  failedQueue = [];
};

// Interceptors
api.interceptors.request.use((config) => {
  const token =
    sessionStorage.getItem(AUTH_TOKEN_KEY) ??
    localStorage.getItem(AUTH_TOKEN_KEY);

  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & {
      _retry?: boolean;
    };

    // Ignore aborted/canceled requests (e.g. React Query aborting an in-flight
    // query when a modal closes). These are not user-facing errors, so never toast.
    if (error.code === "ERR_CANCELED" || error.name === "CanceledError") {
      return Promise.reject(error);
    }

    if (
      error.response?.status === 401 &&
      (error?.response?.data as { message?: string })?.message ===
        "Token Expired" &&
      !originalRequest._retry
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: () => resolve(api(originalRequest)),
            reject
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // API Call for refreshing token will be here

        processQueue(null);
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError as AxiosError);
        sessionStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(AUTH_TOKEN_KEY);
        window.location.href = "/login";
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    if (
      error.response?.status === 401 &&
      (error.response.data as { message?: string })?.message ===
        ACCOUNT_INACTIVE_MESSAGE &&
      hasStoredToken()
    ) {
      endInactiveSession();
      return Promise.reject(error);
    }

    // No token just means "not signed in yet" — the sign-in redirect handles it.
    const data = error.response?.data as { message?: string; error?: string };
    const isMissingToken =
      error.response?.status === 401 && data?.error === "Token not found";
    if (error.response?.status !== 404 && !isMissingToken) {
      toast(getErrorMessage(error), "error");
    }
    return Promise.reject(error);
  }
);

export default api;
