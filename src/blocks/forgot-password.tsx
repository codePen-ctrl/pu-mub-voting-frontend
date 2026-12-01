import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Mail, ShieldCheck, Vote } from "lucide-react";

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

interface ForgotEmailLocationState {
  email?: string;
}

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const state = location.state as ForgotEmailLocationState | null;
  const forgotEmail = state?.email || "";

  useEffect(()=>{
    if(!forgotEmail.trim()) return;
    setEmail(forgotEmail)
  }, [forgotEmail]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await authApi.forgotPassword({
        email: normalizedEmail,
      });

      if (!response.success) {
        throw new Error(
          response.message || "Unable to request a password reset.",
        );
      }

      navigate("/verify-reset-code", {
        state: { email: normalizedEmail },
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
            Forgot your password?
          </h1>

          <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
            No worries. Enter your registered email address and we'll help
            you reset your password.
          </p>
        </div>

        <Card className="cv-login-panel border-border/70 shadow-lg shadow-black/3">
          <CardHeader className="pb-4">
            <span className="mb-2 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Mail className="size-5" />
            </span>

            <CardTitle className="text-lg">Reset your password</CardTitle>

            <CardDescription>
              We'll send a password-reset code to your email.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="forgot-email">Email address</Label>

                <Input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={isSubmitting}
                  required
                />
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
                disabled={isSubmitting}
              >
                {isSubmitting ? "Sending reset code..." : "Send reset code"}
                {!isSubmitting && <ArrowRight className="ml-2 size-4" />}
              </Button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" />
              Your account security matters to us.
            </div>
          </CardContent>
        </Card>

        <div className="mt-5 text-center">
          <Button variant="ghost" size="sm">
            <Link to="/login" className="flex">
              <ArrowLeft className="mr-2 size-4" />
              Back to sign in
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