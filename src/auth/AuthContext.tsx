
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { ApiError } from "@/api/api-types";
import { authApi } from "@/api/auth-api";

export type UserRole = "STUDENT" | "ADMIN";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  mustChangePassword: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  restoreError: string | null;
  signIn: (user: AuthUser) => void;
  signOut: () => void;
  finishLoading: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const signIn = useCallback((nextUser: AuthUser) => {
    setUser(nextUser);
    setRestoreError(null);
    setIsLoading(false);
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    setRestoreError(null);
    setIsLoading(false);
  }, []);

  const finishLoading = useCallback(() => {
    setIsLoading(false);
  }, []);

  // Restore the session after the app loads or the page reloads.
  useEffect(() => {
    let cancelled = false;

    
    async function restoreSession() {
      try {
        const response = await authApi.me();

        if (!response.success) {
          if (!cancelled) setUser(null);
          return;
        }

        const payload = response.data as {
          user?: {
            id: number | string;
            email: string;
            roles: string[];
            must_change_password?: boolean | number;
          };
        };

        const profile = payload?.user;

        if (
          !profile ||
          profile.id === undefined ||
          typeof profile.email !== "string" ||
          !Array.isArray(profile.roles)
        ) {
          if (!cancelled) setUser(null);
          return;
        }

        const roles = profile.roles.map((role) => role.toUpperCase());

        // CampusVote currently supports STUDENT and ADMIN.
        const role = roles.find(
          (value): value is UserRole =>
            value === "STUDENT" || value === "ADMIN"
        );

        if (!role) {
          if (!cancelled) setUser(null);
          return;
        }

        if (!cancelled) {
          setUser({
            id: String(profile.id),
            email: profile.email,
            role,
            mustChangePassword: profile.must_change_password === true || profile.must_change_password === 1,
          });
        }
      } catch (error) {
        if (!cancelled) {
          setUser(null);
          if (!(error instanceof ApiError && (error.statusCode === 401 || error.statusCode === 403))) {
            setRestoreError(error instanceof Error ? error.message : "Unable to check your session.");
          }
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }


    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // Clear local authentication state if automatic refresh fails.
  useEffect(() => {
    function handleSessionExpired() {
      setUser(null);
      setIsLoading(false);
    }

    window.addEventListener(
      "auth:session-expired",
      handleSessionExpired,
    );

    return () => {
      window.removeEventListener(
        "auth:session-expired",
        handleSessionExpired,
      );
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isLoading,
        restoreError,
        signIn,
        signOut,
        finishLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider",
    );
  }

  return context;
}
