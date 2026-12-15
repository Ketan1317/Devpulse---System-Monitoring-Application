import { isAxiosError } from "axios";

type ApiError = {
  status?: unknown;
  error?: unknown;
  timestamp?: unknown;
  message?: unknown;
  fieldErrors?: Record<string, unknown>;
};

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!isAxiosError<ApiError>(error)) return fallback;
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return "The request took too long. Please try again.";
  }
  if (!error.response) {
    return error.code === "ERR_CANCELED" ? fallback : "Could not reach DevPulse. Check your connection and try again.";
  }

  const { status, data } = error.response;
  if (data?.status === status && typeof data.error === "string" && typeof data.timestamp === "string"
      && typeof data.message === "string") {
    const fieldMessage = Object.values(data.fieldErrors ?? {}).find(
      (message): message is string => typeof message === "string" && message.length > 0,
    );
    return fieldMessage ?? (data.message || fallback);
  }
  if (status === 429) return "Too many requests. Please try again shortly.";
  if (status === 502 || status === 503 || status === 504) {
    return "The service is temporarily unavailable...Please try again shortly.";
  }
  return fallback;
}
