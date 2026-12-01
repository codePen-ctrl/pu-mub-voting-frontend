import { useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  ArrowRight,
  Eye,
  EyeOff,
  Fingerprint,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Vote,
} from "lucide-react"

import { ApiError } from "@/api/api-types"
import { authApi } from "@/api/auth-api"
import { useAuth, type UserRole } from "@/auth/AuthContext"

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

interface LoginPayload {
  userId?: string | number
  email?: string
}

interface ProfilePayload {
  user?: {
    id?: string | number
    email?: string
    roles?: string[]
  }
}

function resolveRole(roles: unknown): UserRole | null {
  if (!Array.isArray(roles)) return null

  const normalized = roles.map((role) => String(role).toLowerCase())

  if (normalized.includes("admin")) return "ADMIN"

  if (normalized.includes("student") || normalized.includes("user")) {
    return "STUDENT"
  }

  return null
}

export function LoginPage() {
  const navigate = useNavigate()
  const { signIn } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage("")

    const normalizedEmail = email.trim().toLowerCase()

    if (!normalizedEmail || !password) {
      setErrorMessage("Please enter your email and password.")
      return
    }

    setIsSubmitting(true)

    try {
      const response = await authApi.login({
        email: normalizedEmail,
        password,
      })

      if (!response.success) {
        throw new Error(response.message || "Unable to sign in.")
      }

      const loginData = response.data as LoginPayload

      const profileResponse = await authApi.me()

      if (!profileResponse.success) {
        throw new Error(
          profileResponse.message || "Unable to retrieve your profile."
        )
      }

      const profileData = profileResponse.data as ProfilePayload
      const profile = profileData.user

      if (!profile) {
        throw new Error("The server returned an invalid user profile.")
      }

      const role = resolveRole(profile.roles)

      if (!role) {
        throw new Error(
          "Your account does not have a supported role. Please contact an administrator."
        )
      }

      signIn({
        id: String(profile.id ?? loginData.userId ?? ""),
        email: profile.email ?? loginData.email ?? normalizedEmail,
        role,
      })

      navigate(role === "ADMIN" ? "/admin" : "/student/dashboard", {
        replace: true,
      })
    } catch (error) {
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
      <div
        aria-hidden="true"
        className="cv-login-glow pointer-events-none absolute -top-32 left-1/2 size-80 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative w-full max-w-4xl">
        {/* Main login panel */}
        <div className="cv-login-panel grid overflow-hidden rounded-2xl border border-border/70 bg-card shadow-lg shadow-black/[0.03] md:grid-cols-[0.9fr_1.1fr]">
          {/* Compact information panel */}
          <section className="cv-login-info relative hidden flex-col justify-between overflow-hidden bg-primary p-7 text-primary-foreground md:flex lg:p-9">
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
                Student election platform
              </p>

              <h1 className="max-w-xs text-3xl leading-tight font-bold tracking-tight">
                Your voice.
                <br />
                Your choice.
              </h1>

              <p className="mt-3 max-w-xs text-sm leading-6 text-primary-foreground/75">
                Sign in to participate in campus elections and support the
                candidates you believe in.
              </p>
            </div>

            <div className="relative mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.07] p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                <ShieldCheck className="size-5" />
              </span>

              <div>
                <p className="text-xs font-semibold">Secure access</p>
                <p className="mt-0.5 text-[11px] text-primary-foreground/65">
                  Verified accounts only
                </p>
              </div>
            </div>
          </section>

          {/* Login form */}
          <section className="cv-login-form flex items-center justify-center p-5 sm:p-8 lg:p-9">
            <div className="w-full max-w-sm">
              <div className="cv-login-heading mb-6">
                <span className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Fingerprint className="hidden size-5 md:block" />
                  <Vote className="size-5 md:hidden" />
                </span>

                <h2 className="text-2xl font-bold tracking-tight">
                  Welcome back
                </h2>

                <p className="mt-1.5 text-sm text-muted-foreground">
                  Enter your credentials to continue.
                </p>
              </div>

              <Card className="border-0 bg-transparent shadow-none">
                <CardHeader className="hidden p-0">
                  <CardTitle>Sign in</CardTitle>
                  <CardDescription>
                    Sign in to your CampusVote account.
                  </CardDescription>
                </CardHeader>

                <CardContent className="px-4">
                  <form
                    onSubmit={handleSubmit}
                    className="cv-login-fields space-y-4"
                  >
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="login-email"
                        className="text-xs font-semibold"
                      >
                        Email address
                      </Label>

                      <div className="relative">
                        <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                          id="login-email"
                          type="email"
                          autoComplete="email"
                          placeholder="you@example.com"
                          required
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          disabled={isSubmitting}
                          className="h-10 rounded-lg pl-9 text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <Label
                          htmlFor="login-password"
                          className="text-xs font-semibold"
                        >
                          Password
                        </Label>

                        <Link
                          to="/forgot-password"
                          state={{ email: email.trim().toLowerCase() }}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          Forgot password?
                        </Link>
                      </div>

                      <div className="relative">
                        <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                          id="login-password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          required
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          disabled={isSubmitting}
                          className="h-10 rounded-lg pr-10 pl-9 text-sm"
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

                    {errorMessage && (
                      <div
                        role="alert"
                        className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs leading-5 text-destructive"
                      >
                        {errorMessage}
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="h-10 w-full rounded-lg text-sm font-semibold"
                    >
                      {isSubmitting ? "Signing in..." : "Sign in"}
                      {!isSubmitting && <ArrowRight className="ml-2 size-4" />}
                    </Button>
                  </form>
                </CardContent>

                <CardFooter className="cv-login-footer mt-5 flex-col gap-3 p-0">
                  <div className="flex w-full items-center gap-3">
                    <div className="h-px flex-1 bg-border" />
                    <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                      Secure authentication
                    </span>
                    <div className="h-px flex-1 bg-border" />
                  </div>

                  <Button size="xs" variant="link" className="text-primary/80">
                    <Link to="/admin-signup">
                      Don't have an account?{" "}
                      <span className="font-black text-primary">Signup</span>
                    </Link>
                  </Button>

                  {/* <Button
                    size="xs"
                    variant="link"
                    className="text-primary/80"
                  >
                     <Link 
                      to="/verify-email"
                      state={{ email: email.trim().toLowerCase() }}
                     >Need to verify your email?{" "} <span className="font-black text-primary">Verify Email</span></Link>
                  </Button> */}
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
