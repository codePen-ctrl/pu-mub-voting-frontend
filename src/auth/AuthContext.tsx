
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { authApi } from "@/api/auth-api";

export type UserRole = "STUDENT" | "ADMIN";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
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

  const signIn = useCallback((nextUser: AuthUser) => {
    setUser(nextUser);
    setIsLoading(false);
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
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
          });
        }
      } catch {
        if (!cancelled) setUser(null);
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
