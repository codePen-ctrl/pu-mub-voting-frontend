import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAuth, type UserRole } from "./AuthContext"

interface ProtectedRouteProps {
  allowedRoles?: UserRole[]
  allowPasswordChange?: boolean
}

export default function ProtectedRoute({
  allowedRoles,
  allowPasswordChange = false,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-muted-foreground">Checking authentication...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    )
  }

  if (user?.mustChangePassword && !allowPasswordChange) {
    return <Navigate to="/change-password" replace />
  }

  if (allowPasswordChange && !user?.mustChangePassword) {
    return <Navigate to={user?.role === "ADMIN" ? "/admin" : "/student/dashboard"} replace />
  }

  if (allowedRoles && (!user || !allowedRoles.includes(user.role))) {
    return <Navigate to="/unauthorized" replace />
  }

  return <Outlet />
}