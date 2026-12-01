import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  Vote,
} from "lucide-react";

import { ApiError } from "@/api/api-types";
import { authApi } from "@/api/auth-api";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ResetPasswordLocationState {
  email?: string;
  code?: string;
}

export function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state as ResetPasswordLocationState | null;
  const email = state?.email?.trim().toLowerCase() ?? "";
  const code = state?.code ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!email || !code) {
      setErrorMessage(
        "Your reset session is missing. Please request a new password reset code.",
      );
      return;
    }

    if (newPassword.length < 8) {
      setErrorMessage("Your new password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Your passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await authApi.resetPassword({
        email,
        code,
        newPassword,
      });

      if (!response.success) {
        throw new Error(
          response.message || "Unable to reset your password.",
        );
      }

      navigate("/login", {
        replace: true,
        state: {
          message: "Password reset successfully. You can now sign in.",
          email,
        },
      });
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Something went wrong. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!email || !code) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-muted/30 px-4 py-8 text-foreground">
        <Card className="w-full max-w-md border-border/70">
          <CardHeader>
            <div className="mb-2 flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <LockKeyhole className="size-5" />
            </div>

            <CardTitle>Reset session expired</CardTitle>

            <CardDescription>
              Your email or verification code is missing. Start the
              password reset process again.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <Button className="w-full">
              <Link to="/forgot-password">
                Request a new reset code
                <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-muted/30 px-4 py-8 text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 size-80 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative w-full max-w-md">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Vote className="size-6" />
          </span>

          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">
            CampusVote security
          </p>

          <h1 className="text-2xl font-bold tracking-tight">
            Create a new password
          </h1>

          <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
            Choose a strong password that you haven't used for this account
            before.
          </p>
        </div>

        <Card className="cv-login-panel border-border/70 shadow-lg shadow-black/3">
          <CardHeader className="pb-4">
            <span className="mb-2 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <LockKeyhole className="size-5" />
            </span>

            <CardTitle className="text-lg">Reset your password</CardTitle>

            <CardDescription className="break-all">
              Account:{" "}
              <span className="font-medium text-foreground">{email}</span>
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>

                <div className="relative">
                  <Input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    minLength={8}
                    required
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    disabled={isSubmitting}
                    className="h-10 pr-10"
                  />

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((current) => !current)}
                    disabled={isSubmitting}
                    className="absolute right-1 top-1/2 size-8 -translate-y-1/2 text-muted-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground">
                  Use at least 8 characters. Follow any additional password
                  requirements enforced by your server.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm new password</Label>

                <div className="relative">
                  <Input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Enter your password again"
                    minLength={8}
                    required
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    disabled={isSubmitting}
                    className="h-10 pr-10"
                  />

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirmation"
                        : "Show confirmation"
                    }
                    onClick={() =>
                      setShowConfirmPassword((current) => !current)
                    }
                    disabled={isSubmitting}
                    className="absolute right-1 top-1/2 size-8 -translate-y-1/2 text-muted-foreground"
                  >
                    {showConfirmPassword ? (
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
                  className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
                >
                  {errorMessage}
                </div>
              )}

              <Button
                type="submit"
                className="h-10 w-full"
                disabled={
                  isSubmitting ||
                  newPassword.length < 8 ||
                  confirmPassword.length === 0
                }
              >
                {isSubmitting ? "Resetting password..." : "Reset password"}
                {!isSubmitting && <ArrowRight className="ml-2 size-4" />}
              </Button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" />
              Your password is securely processed by the server.
            </div>
          </CardContent>
        </Card>

        <div className="mt-5 text-center">
          <Button variant="ghost" size="sm">
            <Link
              to="/verify-reset-code"
              state={{ email }}
              className="flex"
            >
              <ArrowLeft className="mr-2 size-4" />
              Back to code verification
            </Link>
          </Button>
        </div>

        <p className="mt-4 text-center text-[11px] text-muted-foreground">
          CampusVote · Student Election Platform
        </p>
      </div>
    </main>
  );
}