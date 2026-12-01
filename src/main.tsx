import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { ApiProvider } from "./contexts/ApiContext.tsx"
import { ErrorProvider } from "./contexts/ErrorContext.tsx"
import { Toaster } from "./components/ui/sonner.tsx"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorProvider>
      <Toaster position="top-right"/>
      
      <ThemeProvider>
        <ApiProvider>
          <App />
        </ApiProvider>
      </ThemeProvider>
    </ErrorProvider>
  </StrictMode>
)
