import { useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  ArrowRight,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Vote,
} from "lucide-react"

import { ApiError } from "@/api/api-types"
import { authApi } from "@/api/auth-api"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function AdminSignupScreen() {
  const navigate = useNavigate()

  const [email, setEmail] = useState("")
  const [adminCode, setAdminCode] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  const [showAdminCode, setShowAdminCode] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage("")

    const normalizedEmail = email.trim().toLowerCase()
    const normalizedAdminCode = adminCode.trim()

    if (
      !normalizedEmail ||
      !normalizedAdminCode ||
      !password ||
      !confirmPassword
    ) {
      setErrorMessage("Please fill in all fields.")
      return
    }

    if (password.length < 8) {
      setErrorMessage("Password must contain at least 8 characters.")
      return
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.")
      return
    }

    setIsSubmitting(true)

    try {
      const response = await authApi.adminSignup({
        email: normalizedEmail,
        password,
        adminCode: normalizedAdminCode,
      })

      if (!response.success) {
        throw new Error(
          response.message || "Unable to create your admin account."
        )
      }

      navigate("/login", {
        replace: true,
      })
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message)
      } else if (error instanceof Error) {
        setErrorMessage(error.message)
      } else {
        setErrorMessage("Something went wrong. Please try again.")
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-muted/30 px-4 py-6 text-foreground sm:px-6">
      {/* Background glow */}
      <div
        aria-hidden="true"
        className="cv-login-glow pointer-events-none absolute -top-32 left-1/2 size-80 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative w-full max-w-4xl">
        {/* Main signup panel */}
        <div className="cv-login-panel grid overflow-hidden rounded-2xl border border-border/70 bg-card shadow-lg shadow-black/[0.03] md:grid-cols-[0.9fr_1.1fr]">
          {/* Information panel */}
          <section className="cv-login-info relative hidden flex-col justify-between overflow-hidden bg-primary p-5 text-primary-foreground md:flex lg:p-7">
            <div
              aria-hidden="true"
              className="absolute -top-16 -right-16 size-48 rounded-full border border-white/10"
            />

            <div
              aria-hidden="true"
              className="absolute -bottom-20 -left-16 size-56 rounded-full bg-white/5 blur-2xl"
            />

            <div className="relative">
              <span className="mb-5 flex size-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <Vote className="size-6" />
              </span>

              <p className="mb-2 text-[10px] font-semibold tracking-[0.2em] text-primary-foreground/70 uppercase">
                Administrator registration
              </p>

              <h1 className="max-w-xs text-3xl leading-tight font-bold tracking-tight">
                Lead.
                <br />
                Manage.
                <br />
                Make a difference.
              </h1>

              <p className="mt-3 max-w-xs text-sm leading-6 text-primary-foreground/75">
                Create your administrator account to manage campus elections,
                voting rooms, candidates, and student participation.
              </p>
            </div>

            <div className="relative mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.07] p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                <ShieldCheck className="size-5" />
              </span>

              <div>
                <p className="text-xs font-semibold">Restricted access</p>
                <p className="mt-0.5 text-[11px] text-primary-foreground/65">
                  Authorized administrators only
                </p>
              </div>
            </div>
          </section>

          {/* Signup form */}
          <section className="cv-login-form flex items-center justify-center p-4 sm:p-5 lg:p-6">
            <div className="w-full max-w-sm">
              <div className="cv-login-heading mb-4">
                <span className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Fingerprint className="hidden size-5 md:block" />
                  <Vote className="size-5 md:hidden" />
                </span>

                <h2 className="text-xl font-bold tracking-tight">
                  Create admin account
                </h2>

                <p className="mt-1 text-xs text-muted-foreground">
                  Register as a CampusVote administrator.
                </p>
              </div>

              <Card className="border-0 bg-transparent shadow-none">
                <CardHeader className="hidden p-0">
                  <CardTitle>Create admin account</CardTitle>
                  <CardDescription>
                    Register your administrator account.
                  </CardDescription>
                </CardHeader>

                <CardContent className="px-4">
                  <form
                    onSubmit={handleSubmit}
                    className="cv-login-fields space-y-3"
                  >
                    {/* Email */}
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="admin-signup-email"
                        className="text-xs font-semibold"
                      >
                        Email address
                      </Label>

                      <div className="relative">
                        <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                          id="admin-signup-email"
                          type="email"
                          autoComplete="email"
                          placeholder="admin@example.com"
                          required
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          disabled={isSubmitting}
                          className="h-10 rounded-lg pl-9 text-sm"
                        />
                      </div>
                    </div>

                    {/* Admin creation code */}
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="admin-signup-code"
                        className="text-xs font-semibold"
                      >
                        Admin creation code
                      </Label>

                      <div className="relative">
                        <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                          id="admin-signup-code"
                          type={showAdminCode ? "text" : "password"}
                          autoComplete="off"
                          placeholder="Enter your admin code"
                          required
                          value={adminCode}
                          onChange={(event) => setAdminCode(event.target.value)}
                          disabled={isSubmitting}
                          className="h-9 rounded-lg pr-10 pl-9 text-sm"
                        />

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={
                            showAdminCode
                              ? "Hide admin code"
                              : "Show admin code"
                          }
                          onClick={() =>
                            setShowAdminCode((current) => !current)
                          }
                          disabled={isSubmitting}
                          className="absolute top-1/2 right-1 size-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showAdminCode ? (
                            <EyeOff className="size-4" />
                          ) : (
                            <Eye className="size-4" />
                          )}
                        </Button>
                      </div>

                      <p className="text-[11px] leading-4 text-muted-foreground">
                        Enter the authorization code provided by an existing
                        administrator.
                      </p>
                    </div>

                    {/* Password */}
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="admin-signup-password"
                        className="text-xs font-semibold"
                      >
                        Password
                      </Label>

                      <div className="relative">
                        <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                          id="admin-signup-password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder="Create a strong password"
                          minLength={8}
                          required
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          disabled={isSubmitting}
                          className="h-9 rounded-lg pr-10 pl-9 text-sm"
                        />

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          onClick={() => setShowPassword((current) => !current)}
                          disabled={isSubmitting}
                          className="absolute top-1/2 right-1 size-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? (
                            <EyeOff className="size-4" />
                          ) : (
                            <Eye className="size-4" />
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Confirm password */}
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="admin-signup-confirm-password"
                        className="text-xs font-semibold"
                      >
                        Confirm password
                      </Label>

                      <div className="relative">
                        <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                          id="admin-signup-confirm-password"
                          type={showConfirmPassword ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder="Re-enter your password"
                          minLength={8}
                          required
                          value={confirmPassword}
                          onChange={(event) =>
                            setConfirmPassword(event.target.value)
                          }
                          disabled={isSubmitting}
                          className="h-9 rounded-lg pr-10 pl-9 text-sm"
                        />

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={
                            showConfirmPassword
                              ? "Hide confirm password"
                              : "Show confirm password"
                          }
                          onClick={() =>
                            setShowConfirmPassword((current) => !current)
                          }
                          disabled={isSubmitting}
                          className="absolute top-1/2 right-1 size-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="size-4" />
                          ) : (
                            <Eye className="size-4" />
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Error */}
                    {errorMessage && (
                      <div
                        role="alert"
                        className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs leading-5 text-destructive"
                      >
                        {errorMessage}
                      </div>
                    )}

                    {/* Submit */}
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="h-10 w-full rounded-lg text-sm font-semibold"
                    >
                      {isSubmitting ? (
                        "Creating account..."
                      ) : (
                        <>
                          Create admin account
                          <ArrowRight className="ml-2 size-4" />
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>

                <CardFooter className="cv-login-footer mt-5 flex-col gap-3 p-0">
                  <div className="flex w-full items-center gap-3">
                    <div className="h-px flex-1 bg-border" />
                    <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                      Secure registration
                    </span>
                    <div className="h-px flex-1 bg-border" />
                  </div>

                  <Button size="xs" variant="link" className="text-primary/80">
                    <Link to="/login">
                      Already have an account?{" "}
                      <span className="font-black text-primary">Login</span>
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </section>
        </div>

        <p className="mt-4 text-center text-[11px] text-muted-foreground">
          CampusVote · Student Election Platform
        </p>
      </div>
    </main>
  )
}
