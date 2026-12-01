
import {
  ApiError,
  type ApiRequestOptions,
} from "./api-types";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

const REFRESH_PATH = "/api/auth/refresh";

let refreshPromise: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}${REFRESH_PATH}`,
          {
            method: "POST",
            credentials: "include",
          },
        );

        return response.ok;
      } catch {
        return false;
      }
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

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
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
  } catch {
    throw new ApiError(
      "Unable to connect to the server. Please check your connection.",
      0,
      "NETWORK_ERROR",
    );
  }

  const isRefreshRequest = path === REFRESH_PATH;

  if (
    response.status === 401 &&
    authenticated &&
    !isRefreshRequest
  ) {
    if (canRetry) {
      const refreshed = await refreshSession();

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
