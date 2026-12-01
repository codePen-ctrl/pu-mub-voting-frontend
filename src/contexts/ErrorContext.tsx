
import {
  createContext,
  useCallback,
  useContext,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { ApiError } from "@/api/api-types";

interface ErrorContextValue {
  showError: (error: unknown) => void;
  clearError: () => void;
}

const ErrorContext = createContext<ErrorContextValue | undefined>(
  undefined,
);

export function ErrorProvider({ children }: { children: ReactNode }) {
  const showError = useCallback((error: unknown) => {
    if (error instanceof ApiError) {
      toast.error(error.message, {
        description: <span className="text-primary">{error.reason}</span>,
      });
      return;
    }

    if (error instanceof Error) {
      toast.error(error.message || "Something went wrong.");
      return;
    }

    toast.error(
      typeof error === "string"
        ? error
        : "Something went wrong. Please try again.",
    );
  }, []);

  const clearError = useCallback(() => {
    toast.dismiss();
  }, []);

  return (
    <ErrorContext.Provider value={{ showError, clearError }}>
      {children}
    </ErrorContext.Provider>
  );
}

export function useError() {
  const context = useContext(ErrorContext);

  if (!context) {
    throw new Error("useError must be used within an ErrorProvider.");
  }

  return context;
}
