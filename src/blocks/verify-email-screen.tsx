import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mail,
  ShieldCheck,
  Vote,
} from "lucide-react";

import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { useError } from "@/contexts/ErrorContext";
import { toast } from "sonner";

interface VerifyEmailLocationState {
  email?: string;
}

interface VerifyEmailScreenProps {
  onVerify?: (email: string, code: string) => Promise<void>;
  onResend?: (email: string) => Promise<void>;
}

export function VerifyEmailScreen({
  onVerify,
  onResend,
}: VerifyEmailScreenProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { showError } = useError();

  const state = location.state as VerifyEmailLocationState | null;
  const email = state?.email ?? "";

  const [code, setCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResendMessage("");

    if (!email) {
      showError("Email address is missing. Please return to signup.");
      return;
    }

    if (code.length !== 6) {
      showError("Please enter the complete 6-digit verification code.");
      return;
    }

    if (!onVerify) {
      showError("The email verification API has not been connected yet.");
      return;
    }

    setIsVerifying(true);

    try {
      await onVerify(email, code);
      toast.message("Email verified successfully",{
        description: <h1 className="text-primary">{email} verified successfully.</h1>
      });
      navigate("/login");
    } catch (error: unknown) {
      showError(error);
    } finally {
      setIsVerifying(false);
    }
  }

  async function handleResend() {
    setResendMessage("");

    if (!email) {
      showError("Email address is missing. Please return to signup.");
      return;
    }

    if (!onResend) {
      showError("The resend verification API has not been connected yet.");
      return;
    }

    setIsResending(true);

    try {
      await onResend(email);
      setResendMessage("A new verification code has been requested.");
      setCode("");
    } catch (error: unknown) {
      showError(error);
    } finally {
      setIsResending(false);
    }
  }

  return (
    <main className="verify-page relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-4 py-3 text-foreground sm:px-6">
      {/* Background glow */}
      <div
        aria-hidden="true"
        className="verify-glow pointer-events-none absolute left-1/2 top-0 size-72 -translate-x-1/2 rounded-full bg-violet-500/10 blur-[90px] sm:size-80"
      />

      <div className="verify-container relative z-10 w-full max-w-90">
        {/* Brand */}
        <header className="verify-enter mb-3 flex items-center justify-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-md shadow-primary/20">
            <Vote className="size-4" />
          </div>

          <div>
            <p className="text-sm font-bold leading-tight tracking-tight">
              CampusVote
            </p>
            <p className="text-[10px] leading-tight text-muted-foreground">
              Student Election Platform
            </p>
          </div>
        </header>

        {/* Verification card */}
        <Card className="verify-card verify-enter-delay overflow-hidden rounded-2xl border-border/70 bg-card shadow-xl shadow-black/[0.05]">

          <CardContent className="px-4 pb-0 pt-4 sm:px-5">
            {/* Heading */}
            <div className="verify-enter-item text-center">
              <div className="verify-icon mx-auto mb-2.5 flex size-10 items-center justify-center rounded-xl border border-primary/15 bg-primary/[0.08] text-primary">
                <Mail className="size-5" strokeWidth={1.7} />
              </div>

              <h1 className="text-xl font-bold tracking-tight">
                Verify your email
              </h1>

              <p className="mx-auto mt-1 max-w-67.5 text-xs leading-5 text-muted-foreground">
                Enter the 6-digit code sent to your email.
              </p>
            </div>

            {/* Email information */}
            <div className="verify-enter-item mt-3">
              {email ? (
                <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border/70 bg-muted/40 p-2">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border/60 bg-background text-primary">
                    <Mail className="size-3.5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] text-muted-foreground">
                      Sent to
                    </p>
                    <p className="truncate text-xs font-semibold">{email}</p>
                  </div>

                  <CheckCircle2 className="size-4 shrink-0 text-primary" />
                </div>
              ) : (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-2.5 text-center">
                  <p className="text-xs leading-5 text-muted-foreground">
                    Email address missing. Please return to signup.
                  </p>
                </div>
              )}
            </div>

            {/* OTP form */}
            <form onSubmit={handleSubmit} className="mt-4">
              <div className="verify-enter-item space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">
                    Verification code
                  </label>
                  <span className="rounded-md bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground">
                    6 DIGITS
                  </span>
                </div>

                <div className="flex justify-center">
                  <InputOTP
                    maxLength={6}
                    pattern="[0-9]*"
                    value={code}
                    onChange={(value) => {
                      setCode(value);
                      setResendMessage("");
                    }}
                    disabled={isVerifying || isResending}
                    aria-label="Six-digit email verification code"
                  >
                    <InputOTPGroup className="gap-1.5 sm:gap-2">
                      {Array.from({ length: 6 }, (_, index) => (
                        <InputOTPSlot
                          key={index}
                          index={index}
                          className="verify-otp-slot size-10 rounded-lg border border-border bg-background text-sm font-semibold shadow-sm first:rounded-lg last:rounded-lg data-[active=true]:border-primary data-[active=true]:ring-2 data-[active=true]:ring-primary/20"
                        />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                </div>

                <p className="text-center text-[10px] leading-4 text-muted-foreground">
                  Check your inbox and spam folder.
                </p>
              </div>

              {resendMessage && (
                <p
                  role="status"
                  className="verify-message mt-2 text-center text-xs font-medium text-primary"
                >
                  {resendMessage}
                </p>
              )}

              {/* Verify button */}
              <Button
                type="submit"
                disabled={
                  isVerifying ||
                  isResending ||
                  !email ||
                  code.length !== 6
                }
                className="verify-enter-item mt-3 h-10 w-full rounded-lg text-sm font-semibold shadow-sm shadow-primary/10 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0"
              >
                {isVerifying ? (
                  <>
                    <span className="verify-spinner mr-2 size-4 rounded-full border-2 border-current border-r-transparent" />
                    Verifying...
                  </>
                ) : (
                  <>
                    Verify email
                    <ArrowRight className="ml-2 size-4" />
                  </>
                )}
              </Button>
            </form>

            {/* Resend code */}
            <div className="verify-enter-item mt-3 border-t border-border/60 pt-3 text-center">
              <p className="text-[11px] text-muted-foreground">
                Didn't receive the code?
              </p>

              <Button
                type="button"
                variant="ghost"
                disabled={isResending || isVerifying || !email}
                onClick={handleResend}
                className="mt-0.5 h-8 rounded-lg px-3 text-xs font-semibold text-primary hover:bg-primary/5 hover:text-primary"
              >
                {isResending ? (
                  <>
                    <span className="verify-spinner mr-2 size-3.5 rounded-full border-2 border-current border-r-transparent" />
                    Sending new code...
                  </>
                ) : (
                  "Resend verification code"
                )}
              </Button>
            </div>
          </CardContent>

          {/* Compact footer */}
          <CardFooter className="flex-col gap-1.5 border-t border-border/60 bg-muted/20 px-4 py-0">
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <ShieldCheck className="size-3.5 text-primary" />
              Your verification code is private and secure.
            </div>

            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex h-6 items-center text-[11px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="mr-1 size-3" />
              Back to previous page
            </button>
          </CardFooter>
        </Card>

        {/* Bottom note */}
        <footer className="verify-enter-delay mt-3 space-y-1 text-center">
          <p className="text-[10px] text-muted-foreground">
            CampusVote · Every voice matters.
          </p>

          <p className="text-[11px] text-muted-foreground">
            Having trouble?{" "}
            <Link
              to="/login"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Return to login
            </Link>
          </p>
        </footer>
      </div>
    </main>
  );
}