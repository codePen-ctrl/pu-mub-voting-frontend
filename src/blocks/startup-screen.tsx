import { Navigate, Link } from "react-router-dom"
import { useAuth } from "@/auth/AuthContext"
import { Button } from "@/components/ui/button"
import { SplashScreen } from "@/blocks/splash-screen"

export function StartupScreen() {
  const { isLoading, isAuthenticated, user, restoreError } = useAuth()
  if (isLoading) return <SplashScreen />
  if (restoreError) {
    return (
      <main className="flex min-h-svh items-center justify-center px-5">
        <div className="max-w-md space-y-4 rounded-xl border bg-card p-6 text-center">
          <h1 className="text-xl font-semibold">Unable to connect to CampusVote</h1>
          <p role="alert" className="text-sm text-muted-foreground">{restoreError}</p>
          <div className="flex justify-center gap-3">
            <Button onClick={() => window.location.reload()}>Try again</Button>
            <Link to="/login" className="self-center text-sm underline">Sign in</Link>
          </div>
        </div>
      </main>
    )
  }
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />
  return <Navigate to={user.mustChangePassword ? "/change-password" : user.role === "ADMIN" ? "/admin" : "/student/dashboard"} replace />
}
