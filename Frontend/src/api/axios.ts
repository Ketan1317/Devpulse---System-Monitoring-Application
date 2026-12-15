import axios from "axios";
import { jwtDecode } from "jwt-decode";
import type { LoginResponse } from "@/types/auth";

export const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL ?? "").trim().replace(/\/+$/, "");

const api = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  withCredentials: true,
  timeout: 30_000,
});

export function readAuth(): LoginResponse | null {
  const savedAuth = localStorage.getItem("auth");
  if (!savedAuth) return null;

  try {
    const auth = JSON.parse(savedAuth);
    if (typeof auth?.accessToken === "string" && auth.accessToken) return auth;
  } catch {
    // Discard an invalid saved session.
  }

  localStorage.removeItem("auth");
  return null;
}

export function authAccountId(token?: string) {
  if (!token) return undefined;

  try {
    return jwtDecode(token).sub ?? token;
  } catch {
    return token;
  }
}

let refreshRequest: Promise<LoginResponse> | undefined;

export function refreshSession() {
  refreshRequest ??= api.post<LoginResponse>("/auth/refresh")
    .then(({ data }) => data)
    .finally(() => { refreshRequest = undefined; });
  return refreshRequest;
}

export async function revokeSession() {
  await refreshRequest?.catch(() => undefined);
  await api.post("/auth/logout");
}

api.interceptors.request.use((config) => {
  const auth = readAuth();

  if (auth && !config.url?.startsWith("/auth/")) {
    config.headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const config = error.config;
    if (error.response?.status !== 401 || !config || config.url?.startsWith("/auth/")) {
      throw error;
    }

    const current = readAuth();
    const requestToken = config.headers.Authorization?.replace(/^Bearer /, "");
    if (config.signal?.aborted || !current ||
        authAccountId(requestToken) !== authAccountId(current.accessToken)) {
      throw error;
    }

    if (!config.sessionRetried) {
      config.sessionRetried = true;
      if (requestToken !== current.accessToken) return api.request(config);

      try {
        const refreshed = await refreshSession();
        const latest = readAuth();
        if (authAccountId(refreshed.accessToken) !== authAccountId(current.accessToken)) throw error;
        if (latest?.accessToken === current.accessToken) {
          localStorage.setItem("auth", JSON.stringify(refreshed));
        }
        if (!config.signal?.aborted && readAuth()?.accessToken === refreshed.accessToken) {
          return api.request(config);
        }
      } catch (refreshError) {
        if (!axios.isAxiosError(refreshError) || refreshError.response?.status !== 401) {
          throw refreshError;
        }
      }

      if (config.signal?.aborted || readAuth()?.accessToken !== current.accessToken) throw error;
    }

    localStorage.removeItem("auth");
    window.location.replace("/login?reason=auth_expired");
    throw error;
  }
);

export default api;
