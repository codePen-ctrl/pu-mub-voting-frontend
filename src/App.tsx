import { lazy, Suspense } from "react"
import { AuthProvider } from "./auth/AuthContext"
import { BrowserRouter, Route, Routes } from "react-router-dom"
import { UnauthorizedPage } from "./blocks/unauthorized-screen"
import GuestRoute from "./auth/GuestRoute"
import ProtectedRoute from "./auth/ProtectedRoute"
import NotFoundPage from "./blocks/notFound-screen"
import { LoginPage } from "./blocks/admin-login-screen"
import { AdminSignupScreen } from "./blocks/admin-signup-screen"
import { StartupScreen } from "./blocks/startup-screen"
// import { VerifyEmailScreen } from "./blocks/verify-email-screen"
// import { useCallback } from "react"
// import { authApi } from "./api/auth-api"
// import { ForgotPasswordPage } from "./blocks/forgot-password"
// import { VerifyResetCodePage } from "./blocks/verify-reset-code"
// import { ResetPasswordPage } from "./blocks/reset-password"
const FirstLoginPasswordPage = lazy(() => import("./blocks/first-login-password"))
const AdminLayout = lazy(() => import("./blocks/admin/AdminLayout"))
const DepartmentsPage = lazy(() => import("./blocks/admin/DepartmentsPage"))
const AcademicYearsPage = lazy(() => import("@/blocks/admin/AcademicYearsPage"))
const SectionsPage = lazy(() => import("@/blocks/admin/SectionsPage"))
const StudentsPage = lazy(() => import("./blocks/admin/StudentsPage"))
const StudentImportPage = lazy(() => import("./blocks/admin/StudentImportPage"))
const StudentManualImportPage = lazy(() => import("./blocks/admin/StudentManualImportPage"))
const VotingRoomsPage = lazy(() => import("./blocks/admin/VotingRoomsPage"))
const CandidatesPage = lazy(() => import("./blocks/admin/CandidatesPage"))
const AdminDashboardPage = lazy(() => import("./blocks/admin/AdminDashboardPage"))
const StudentLayout = lazy(() => import("./blocks/user/StudentLayout"))
const StudentVotingPage = lazy(() => import("./blocks/user/StudentVotingPage"))
const StudentResultsPage = lazy(() => import("@/blocks/user/StudentResultsPage"))
const AdminResultsPage = lazy(() => import("@/blocks/admin/AdminResultsPage"))
const StudentDashboardPage = lazy(() => import("./blocks/user/StudentDashboardPage"))
const StudentProfileSettingsPage = lazy(() => import("./blocks/user/StudentProfileSettingsPage"))
const AdminProfileSettingsPage = lazy(() => import("./blocks/admin/AdminProfileSettingsPage"))

export default function App() {
  // const handleResend = useCallback(async (email: string) => {
  //   await authApi.resendVerificationCode({
  //     email,
  //   })
  // }, [])

  // const handleVerify = useCallback(async (email: string, code: string) => {
  //   await authApi.verifyEmail({
  //     email,
  //     code,
  //   })
  // }, [])

  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<div aria-live="polite" className="flex min-h-svh items-center justify-center text-muted-foreground">Loading...</div>}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<StartupScreen />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Guest-only routes */}
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin-signup" element={<AdminSignupScreen />} />
            {/* <Route path="/verify-email" element={<VerifyEmailScreen onResend={handleResend} onVerify={handleVerify}/>} /> */}
            {/* <Route path="/forgot-password" element={<ForgotPasswordPage />}/> */}
            {/* <Route path="/verify-reset-code" element={<VerifyResetCodePage />}/> */}
            {/* <Route path="/reset-password" element={<ResetPasswordPage />}/> */}
          </Route>

          <Route element={<ProtectedRoute allowPasswordChange />}>
            <Route path="/change-password" element={<FirstLoginPasswordPage />} />
          </Route>

          {/* Student-only routes */}
          <Route element={<ProtectedRoute allowedRoles={["STUDENT"]} />}>
            <Route path="/student" element={<StudentLayout />}>
              <Route path="dashboard" element={<StudentDashboardPage />} />
              <Route path="voting-rooms" element={<StudentVotingPage />} />
              <Route path="voting-results" element={<StudentResultsPage />} />
              <Route path="profile" element={<StudentProfileSettingsPage />} />
            </Route>
          </Route>

          {/* Admin-only routes */}
          <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="departments" element={<DepartmentsPage />} />
              <Route path="academic-years" element={<AcademicYearsPage />} />
              <Route path="sections" element={<SectionsPage />} />
              <Route path="students" element={<StudentsPage />} />
              <Route path="voting-rooms" element={<VotingRoomsPage />} />
              <Route path="candidates" element={<CandidatesPage />} />
              <Route path="results" element={<AdminResultsPage />} />
              <Route path="settings" element={<AdminProfileSettingsPage />} />

              <Route path="students/import" element={<StudentImportPage />} />

              <Route
                path="students/manual-import"
                element={<StudentManualImportPage />}
              />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  )
}
