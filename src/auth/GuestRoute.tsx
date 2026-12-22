import { Navigate, Outlet } from "react-router-dom"
import { useAuth } from "./AuthContext"

export default function GuestRoute() {
  const { isAuthenticated, isLoading, user } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-muted-foreground">Checking authentication...</p>
      </div>
    )
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to={user?.mustChangePassword ? "/change-password" : user?.role === "ADMIN" ? "/admin" : "/student/dashboard"}
        replace
      />
    )
  }

  return <Outlet />
}