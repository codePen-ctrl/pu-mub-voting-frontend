
import {
  ApiError,
  type ApiRequestOptions,
} from "./api-types";

// Relative production requests go through Vercel's same-origin API rewrite.
const API_BASE_URL = import.meta.env.PROD
  ? ""
  : (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

const REFRESH_PATH = "/api/auth/refresh";
let refreshPromise: Promise<boolean> | null = null;
let refreshGeneration = 0;

function requestTimeout(path: string): number {
  if (path === "/api/auth/login" || path === "/api/auth/change-password") return 90000;
  if (path === "/api/students/import") return 120000;
  if (path === REFRESH_PATH || path === "/api/auth/me") return 15000;
  return 30000;
}

async function fetchWithTimeout(path: string, options: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const signal = options.signal;
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  else signal?.addEventListener("abort", abort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, requestTimeout(path));
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      cache: "no-store",
      signal: controller.signal,
    });
    // Read the complete response under the same deadline. Rebuild only the
    // JSON/text body needed by the API client, preserving status and headers.
    const responseBody = await response.arrayBuffer();
    return new Response(
      response.status === 204 || response.status === 205 || response.status === 304 ? null : responseBody,
      { status: response.status, statusText: response.statusText, headers: response.headers },
    );
  } catch (error) {
    if (timedOut) {
      const isMutation = options.method && options.method !== "GET" && options.method !== "HEAD";
      throw new ApiError(
        isMutation
          ? "The request timed out. Its result may be uncertain; check the status before retrying."
          : "The server is taking too long to respond. Please try again.",
        0,
        "REQUEST_TIMEOUT",
      );
    }
    if (signal?.aborted) throw error;
    throw new ApiError("Unable to connect to the server. Please check your connection.", 0, "NETWORK_ERROR");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const response = await fetchWithTimeout(REFRESH_PATH, {
        method: "POST",
        credentials: "include",
      });
      if (response.status === 401 || response.status === 403) return false;
      if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
        throw new ApiError("Unable to refresh your session. Please try again.", response.status, "REFRESH_UNAVAILABLE");
      }
      refreshGeneration += 1;
      return true;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

function notifySessionExpired(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth:session-expired"));
  }
}

async function request<T>(
  path: string,
  options: ApiRequestOptions = {},
  canRetry = true,
): Promise<T> {
  const {
    body,
    authenticated = false,
    headers: customHeaders,
    ...fetchOptions
  } = options;

  const headers = new Headers(customHeaders);

  if (body !== undefined && !(body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  // Authentication is handled by HttpOnly cookies.
  // Do not attach an access token through Authorization.

  const generation = refreshGeneration;
  const response = await fetchWithTimeout(path, {
    ...fetchOptions,
    headers,
    credentials: "include",
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
  });

  const isRefreshRequest = path === REFRESH_PATH;

  if (
    response.status === 401 &&
    authenticated &&
    !isRefreshRequest
  ) {
    if (canRetry) {
      const refreshed = generation !== refreshGeneration || await refreshSession();

      if (refreshed) {
        // Retry the original request only once.
        return request<T>(path, options, false);
      }
    }

    // Refresh failed, or the retry also returned 401.
    notifySessionExpired();
  }

  const contentType = response.headers.get("content-type");
  const isJson = contentType?.includes("application/json") ?? false;

  let result: unknown;

  if (response.status !== 204) {
    try {
      result = isJson
        ? await response.json()
        : await response.text();
    } catch {
      result = undefined;
    }
  }

  if (!response.ok) {
    const payload =
      typeof result === "object" && result !== null
        ? (result as Record<string, unknown>)
        : {};

    const message =
      typeof payload.message === "string"
        ? payload.message
        : `Request failed with status ${response.status}.`;

    const reason =
      typeof payload.reason === "string"
        ? payload.reason
        : undefined;

    throw new ApiError(
      message,
      response.status,
      reason,
      result,
    );
  }

  if (response.status !== 204 && !isJson) {
    throw new ApiError("The API returned an unexpected response. Please try again.", response.status, "INVALID_API_RESPONSE");
  }
  return result as T;
}

export const apiClient = {
  get<T>(path: string, options?: ApiRequestOptions) {
    return request<T>(path, {
      ...options,
      method: "GET",
    });
  },

  post<T>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ) {
    return request<T>(path, {
      ...options,
      method: "POST",
      body,
    });
  },

  put<T>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ) {
    return request<T>(path, {
      ...options,
      method: "PUT",
      body,
    });
  },

  patch<T>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ) {
    return request<T>(path, {
      ...options,
      method: "PATCH",
      body,
    });
  },

  delete<T>(path: string, options?: ApiRequestOptions) {
    return request<T>(path, {
      ...options,
      method: "DELETE",
    });
  },
};
