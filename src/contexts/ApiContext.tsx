
import {
  createContext,
  useContext,
  type ReactNode,
} from "react";

import { apiClient } from "@/api/api-client";

interface ApiContextValue {
  client: typeof apiClient;
}

const ApiContext = createContext<ApiContextValue | undefined>(
  undefined,
);

interface ApiProviderProps {
  children: ReactNode;
}

export function ApiProvider({ children }: ApiProviderProps) {
  return (
    <ApiContext.Provider value={{ client: apiClient }}>
      {children}
    </ApiContext.Provider>
  );
}

export function useApi(): ApiContextValue {
  const context = useContext(ApiContext);

  if (!context) {
    throw new Error(
      "useApi must be used inside an ApiProvider.",
    );
  }

  return context;
}
