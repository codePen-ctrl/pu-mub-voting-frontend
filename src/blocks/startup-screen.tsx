
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { authApi } from "@/api/auth-api";
import { ApiError } from "@/api/api-types";
import { useApi } from "@/contexts/ApiContext";
import { useAuth, type UserRole } from "@/auth/AuthContext";
import { useError } from "@/contexts/ErrorContext";
import { SplashScreen } from "@/blocks/splash-screen";

interface ProfilePayload {
  user?: {
    id?: string | number;
    email?: string;
    roles?: string[];
  };
}

function resolveRole(roles: unknown): UserRole | null {
  if (!Array.isArray(roles)) return null;

  const normalized = roles.map((role) =>
    String(role).toLowerCase(),
  );

  if (normalized.includes("admin")) return "ADMIN";

  if (
    normalized.includes("student") ||
    normalized.includes("user")
  ) {
    return "STUDENT";
  }

  return null;
}

function isNetworkError(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.reason === "NETWORK_ERROR";
  }

  // fetch typically throws TypeError when a request cannot be completed.
  return error instanceof TypeError;
}

export function StartupScreen() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const { showError } = useError();

  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      try {
        const response = await authApi.me();

        if (!response.success) {
          throw new Error(
            response.message || "Unable to verify your session.",
          );
        }

        const data = response.data as ProfilePayload;
        const user = data.user;

        if (!user) {
          throw new Error("The server returned an invalid profile.");
        }

        const role = resolveRole(user.roles);

        if (!role) {
          throw new Error(
            "Your account has an unsupported role.",
          );
        }

        if (cancelled) return;

        signIn({
          id: String(user.id ?? ""),
          email: user.email ?? "",
          role,
        });

        navigate(
          role === "ADMIN" ? "/admin" : "/student/dashboard",
          { replace: true },
        );
      } catch (error: unknown) {
        if (cancelled) return;

        if (isNetworkError(error)) {
          showError(
            new ApiError(
              "NETWORK CONNECTION ERROR",
              0,
              "Unable to connect to the server."
            ),
          );

          return;
        } else if (
          error instanceof ApiError &&
          (error.statusCode === 401 ||
            error.statusCode === 403)
        ) {

        } else if (
          error instanceof ApiError &&
          error.statusCode >= 500
        ) {
          showError(
            new ApiError(
              "The server is temporarily unavailable.",
              error.statusCode,
              "SERVER_ERROR",
            ),
          );
        } else {
          showError(error);
        }

        navigate("/login", { replace: true });
      }
    }

    void checkSession();

    return () => {
      cancelled = true;
    };
  }, [
    navigate,
    signIn,
    showError,
  ]);

  return <SplashScreen />;
}
