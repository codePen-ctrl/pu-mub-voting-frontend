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
import AdminLayout from "./blocks/admin/AdminLayout"
import DepartmentsPage from "./blocks/admin/DepartmentsPage"
import AcademicYearsPage from "@/blocks/admin/AcademicYearsPage"
import SectionsPage from "@/blocks/admin/SectionsPage"
import StudentsPage from "./blocks/admin/StudentsPage"
import StudentImportPage from "./blocks/admin/StudentImportPage"
import StudentManualImportPage from "./blocks/admin/StudentManualImportPage"
import VotingRoomsPage from "./blocks/admin/VotingRoomsPage"
import CandidatesPage from "./blocks/admin/CandidatesPage"
import AdminDashboardPage from "./blocks/admin/AdminDashboardPage"
import StudentLayout from "./blocks/user/StudentLayout"
import StudentVotingPage from "./blocks/user/StudentVotingPage"
import StudentResultsPage from "@/blocks/user/StudentResultsPage"
import AdminResultsPage from "@/blocks/admin/AdminResultsPage"
import StudentDashboardPage from "./blocks/user/StudentDashboardPage"
import StudentProfileSettingsPage from "./blocks/user/StudentProfileSettingsPage"
import AdminProfileSettingsPage from "./blocks/admin/AdminProfileSettingsPage"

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
      </BrowserRouter>
    </AuthProvider>
  )
}
