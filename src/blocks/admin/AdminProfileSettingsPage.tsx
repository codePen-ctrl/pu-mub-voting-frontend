import { toast } from "sonner";
import { useAuth } from "@/auth/AuthContext";
import { useNavigate } from "react-router-dom";

import { useEffect, useState, type FormEvent } from "react";
import {
  ShieldCheck,
  Mail,
  UserRound,
  Settings2,
  CircleUserRound,
  CheckCircle2,
  AlertCircle,
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
  ChevronRight,
  LogOut,
} from "lucide-react";

import { authApi } from "@/api/auth-api";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AdminProfile = {
  id: number;
  email: string;
  status: string;
  email_verified: boolean | number;
  created_at?: string;
  roles: string[];
  name?: string;
};

type ApiEnvelope = {
  success: boolean;
  message?: string;
  data?: {
    user?: AdminProfile;
  };
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "AD";

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function getDisplayName(profile: AdminProfile) {
  return profile.name?.trim() || `Admin #${profile.id}`;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === "object" && error !== null) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string;
          };
        };
      }
    ).response;

    if (response?.data?.message) {
      return response.data.message;
    }
  }

  return fallback;
}

export default function AdminProfileSettingsPage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("profile");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        setLoading(true);
        setError("");

        const response = await authApi.me();

        const outer = response as unknown as {
          data?: ApiEnvelope | { data?: ApiEnvelope["data"] };
          success?: boolean;
          message?: string;
        };

        const body = (
          outer.data &&
          typeof outer.data === "object" &&
          "success" in outer.data
            ? outer.data
            : outer
        ) as ApiEnvelope;

        const user = body.data?.user;

        if (!body.success || !user) {
          throw new Error(
            body.message || "Unable to retrieve your admin profile.",
          );
        }

        if (active) {
          setProfile({
            ...user,
            roles: user.roles ?? [],
          });
        }
      } catch (err) {
        if (active) {
          setError(
            getErrorMessage(err, "Unable to load your admin profile."),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const { signOut } = useAuth();
  const navigate = useNavigate();

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(
        "Your new password must be at least 8 characters long.",
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "Your new password must be different from your current password.",
      );
      return;
    }

    try {
      setPasswordLoading(true);

      const response = await authApi.changePassword({
        currentPassword,
        newPassword,
      });

      const result = response as unknown as {
        data?: {
          success?: boolean;
          message?: string;
        };
        success?: boolean;
        message?: string;
      };

      const body =
        result.data &&
        typeof result.data === "object" &&
        "success" in result.data
          ? result.data
          : result;

      if (body.success === false) {
        throw new Error(body.message || "Unable to change your password.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      signOut();
      toast.success("Password changed. Please sign in again.");
      navigate("/login", { replace: true });
    } catch (err) {
      setPasswordError(
        getErrorMessage(err, "Unable to change your password."),
      );
    } finally {
      setPasswordLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-muted-foreground">
          <LoaderCircle className="h-5 w-5 animate-spin text-violet-500" />
          <span>Loading your profile...</span>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-3xl p-4 sm:p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Unable to load profile</AlertTitle>
          <AlertDescription>
            {error || "Admin profile not found."}
          </AlertDescription>
        </Alert>

        <Button
          variant="outline"
          className="mt-4"
          onClick={() => window.location.reload()}
        >
          Try again
        </Button>
      </div>
    );
  }

  const displayName = getDisplayName(profile);
  const verified =
    profile.email_verified === true ||
    Number(profile.email_verified) === 1;
  const status = profile.status || "UNKNOWN";

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4 pb-10 sm:p-6 lg:p-8">
      {/* Page heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-violet-600 dark:text-violet-400">
            <ShieldCheck className="h-4 w-4" />
            Administrator account
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Profile &amp; Settings
          </h1>

          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            Manage your administrator account and security.
          </p>
        </div>

        <Badge
          variant="outline"
          className="w-fit gap-1.5 rounded-full border-violet-200 px-3 py-1.5 dark:border-violet-900"
        >
          <ShieldCheck className="h-4 w-4 text-violet-500" />
          {profile.roles[0] || "admin"}
        </Badge>
      </div>

      {/* Profile banner */}
      <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
        <div className="h-28 bg-gradient-to-r from-violet-800 via-violet-600 to-fuchsia-500 sm:h-36" />

        <CardContent className="relative -mt-10 px-5 pb-6 sm:-mt-12 sm:px-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <Avatar className="h-20 w-20 border-4 border-background shadow-md sm:h-24 sm:w-24">
              <AvatarFallback className="bg-violet-100 text-xl font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-200">
                {getInitials(displayName)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1 pb-1">
              <h2 className="break-words text-xl font-bold sm:text-2xl">
                {displayName}
              </h2>

              <p className="mt-1 flex items-center gap-2 break-all text-sm text-muted-foreground">
                <Mail className="h-4 w-4 shrink-0" />
                {profile.email}
              </p>
            </div>

            <Badge
              variant="secondary"
              className="w-fit gap-1.5 rounded-full px-3 py-1.5"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  status.toUpperCase() === "ACTIVE"
                    ? "bg-emerald-500"
                    : "bg-amber-500"
                }`}
              />
              {status}
            </Badge>
          </div>

          <Separator className="my-6" />

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950">
                <UserRound className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Admin ID</p>
                <p className="mt-1 font-semibold">#{profile.id}</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">
                  Email verification
                </p>
                <p className="mt-1 font-semibold">
                  {verified ? "Verified" : "Not verified"}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Account role</p>
                <p className="mt-1 font-semibold capitalize">
                  {profile.roles.join(", ") || "Admin"}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Profile and settings */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-5"
      >
        <TabsList className="rounded-xl w-full h-12">
          <TabsTrigger value="profile" className="gap-2 rounded-lg py-2.5">
            <UserRound className="h-4 w-4" />
            My Profile
          </TabsTrigger>

          <TabsTrigger value="settings" className="gap-2 rounded-lg py-2.5">
            <Settings2 className="h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-5">
          <Card className="rounded-2xl border-border/70">
            <CardHeader>
              <CardTitle className="text-lg">
                Account information
              </CardTitle>
              <CardDescription>
                Details associated with your administrator account.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <Mail className="h-5 w-5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Email address</p>
                    <p className="break-all text-sm text-muted-foreground">
                      {profile.email}
                    </p>
                  </div>
                </div>

                <Badge variant={verified ? "secondary" : "outline"}>
                  {verified ? "Verified" : "Unverified"}
                </Badge>
              </div>

              <Separator />

              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Account status</p>
                  <p className="text-sm text-muted-foreground">{status}</p>
                </div>
              </div>

              {profile.created_at && (
                <>
                  <Separator />
                  <div>
                    <p className="text-sm font-medium">Account created</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {new Date(profile.created_at).toLocaleDateString(
                        undefined,
                        {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        },
                      )}
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-5">
          {/* Change password */}
          <Card className="rounded-2xl border-border/70">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
                  <LockKeyhole className="h-5 w-5" />
                </div>

                <div>
                  <CardTitle className="text-lg">
                    Change password
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Verify your current password before changing it.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {passwordError && (
                <Alert variant="destructive" className="mb-5">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Password not changed</AlertTitle>
                  <AlertDescription>{passwordError}</AlertDescription>
                </Alert>
              )}

              {passwordSuccess && (
                <Alert className="mb-5 border-emerald-200 text-emerald-700 dark:border-emerald-900 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertTitle>Password updated</AlertTitle>
                  <AlertDescription>{passwordSuccess}</AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleChangePassword} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="admin-current-password">
                    Current password
                  </Label>
                  <Input
                    id="admin-current-password"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => {
                      setCurrentPassword(event.target.value);
                      setPasswordError("");
                      setPasswordSuccess("");
                    }}
                    placeholder="Enter your current password"
                    disabled={passwordLoading}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-new-password">New password</Label>
                  <Input
                    id="admin-new-password"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => {
                      setNewPassword(event.target.value);
                      setPasswordError("");
                      setPasswordSuccess("");
                    }}
                    placeholder="Enter your new password"
                    minLength={8}
                    disabled={passwordLoading}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Use at least 8 characters.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-confirm-password">
                    Confirm new password
                  </Label>
                  <Input
                    id="admin-confirm-password"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setPasswordError("");
                      setPasswordSuccess("");
                    }}
                    placeholder="Re-enter your new password"
                    minLength={8}
                    disabled={passwordLoading}
                    required
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowPasswords((visible) => !visible)}
                  className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  aria-pressed={showPasswords}
                >
                  {showPasswords ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                  {showPasswords ? "Hide passwords" : "Show passwords"}
                </button>

                <Separator />

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={passwordLoading}
                    onClick={() => {
                      setCurrentPassword("");
                      setNewPassword("");
                      setConfirmPassword("");
                      setPasswordError("");
                      setPasswordSuccess("");
                    }}
                  >
                    Clear fields
                  </Button>

                  <Button
                    type="submit"
                    disabled={passwordLoading}
                    className="bg-violet-600 text-white hover:bg-violet-700"
                  >
                    {passwordLoading ? (
                      <>
                        <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                        Updating password...
                      </>
                    ) : (
                      <>
                        <LockKeyhole className="mr-2 h-4 w-4" />
                        Update password
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Security information */}
          <Card className="rounded-2xl border-border/70">
            <CardHeader>
              <CardTitle className="text-lg">
                Account security
              </CardTitle>
              <CardDescription>
                Security information for your administrator account.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-1">
              <div className="flex items-center gap-3 rounded-xl p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950">
                  <ShieldCheck className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-medium">Email verification</p>
                  <p className="text-sm text-muted-foreground">
                    {verified
                      ? "Your email address is verified."
                      : "Your email address is not verified."}
                  </p>
                </div>

                <Badge variant={verified ? "secondary" : "outline"}>
                  {verified ? "Verified" : "Pending"}
                </Badge>
              </div>

              <Separator />

              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-muted/60"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950">
                  <CircleUserRound className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-medium">View profile details</p>
                  <p className="text-sm text-muted-foreground">
                    Review your administrator account information.
                  </p>
                </div>

                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>

              <Separator />

              <div className="flex items-center gap-3 rounded-xl p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
                  <LogOut className="h-5 w-5 text-muted-foreground" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-medium">Sign out</p>
                  <p className="text-sm text-muted-foreground">
                    End your current administrator session.
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    window.dispatchEvent(
                      new CustomEvent("campusvote:signout-requested"),
                    );
                  }}
                >
                  Sign out
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </main>
  );
}