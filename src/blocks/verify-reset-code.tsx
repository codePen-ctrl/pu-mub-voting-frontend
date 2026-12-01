import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Mail,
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
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

interface VerifyResetCodeLocationState {
  email?: string;
}

export function VerifyResetCodePage() {
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state as VerifyResetCodeLocationState | null;
  const email = state?.email?.trim().toLowerCase() ?? "";

  const [code, setCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!email) {
      setErrorMessage(
        "Your email address is missing. Please request a password reset again.",
      );
      return;
    }

    if (code.length !== 6) {
      setErrorMessage("Please enter the complete 6-digit code.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await authApi.verifyResetCode({
        email,
        code,
      });

      if (!response.success) {
        throw new Error(
          response.message || "The verification code is invalid.",
        );
      }

      navigate("/reset-password", {
        state: {
          email,
          code,
        },
      });
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage(
          "Unable to verify the code. Please try again.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!email) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-muted/30 px-4 py-8 text-foreground">
        <Card className="w-full max-w-md border-border/70">
          <CardHeader>
            <div className="mb-2 flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <Mail className="size-5" />
            </div>

            <CardTitle>Email address missing</CardTitle>

            <CardDescription>
              Start the password reset process first so we know where to
              send your verification code.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <Button className="w-full">
              <Link to="/forgot-password">
                Request reset code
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
            Check your email
          </h1>

          <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
            Enter the six-digit password reset code sent to your email.
          </p>
        </div>

        <Card className="cv-login-panel border-border/70 shadow-lg shadow-black/[0.03]">
          <CardHeader className="pb-4">
            <span className="mb-2 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <KeyRound className="size-5" />
            </span>

            <CardTitle className="text-lg">
              Verify reset code
            </CardTitle>

            <CardDescription className="break-all">
              Code sent to{" "}
              <span className="font-medium text-foreground">{email}</span>
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex justify-center">
                <InputOTP
                  maxLength={6}
                  value={code}
                  onChange={(value) => {
                    setCode(value);
                    setErrorMessage("");
                  }}
                  disabled={isSubmitting}
                  inputMode="numeric"
                  pattern="^[0-9]+$"
                  aria-label="Six-digit password reset code"
                >
                  <InputOTPGroup className="gap-2">
                    {Array.from({ length: 6 }, (_, index) => (
                      <InputOTPSlot
                        key={index}
                        index={index}
                        className="size-11 rounded-lg border text-base font-semibold first:rounded-lg last:rounded-lg sm:size-12"
                      />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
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
                disabled={isSubmitting || code.length !== 6}
              >
                {isSubmitting ? "Verifying code..." : "Verify code"}
                {!isSubmitting && (
                  <ArrowRight className="ml-2 size-4" />
                )}
              </Button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" />
              Never share your verification code with anyone.
            </div>
          </CardContent>
        </Card>

        <div className="mt-5 flex flex-col items-center gap-2">
          <Button  variant="ghost" size="sm">
            <Link to="/forgot-password" state={{ email }} className="flex">
              <ArrowLeft className="mr-2 size-4" />
              Back to forgot password
            </Link>
          </Button>

          <p className="text-center text-[11px] text-muted-foreground">
            Didn't receive a code? Return to the previous screen to request
            another one.
          </p>
        </div>

        <p className="mt-4 text-center text-[11px] text-muted-foreground">
          CampusVote · Student Election Platform
        </p>
      </div>
    </main>
  );
}