
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  Check,
  Clock,
  Copy,
  KeyRound,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Users,
  UserRound,
  Vote,
  Eye,
  EyeClosed,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  adminDashboardApi,
  type AdminCreationCode,
  type AdminDashboardStats,
  type NearTimeoutRoom,
  type RecentActivity,
} from "@/api/admin-dashboard-api";

function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatCountdown(seconds: number): string {
  if (seconds <= 0) return "Expired";

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function getRemainingSeconds(expiresAt: string, now: number): number {
  const expiry = new Date(expiresAt).getTime();

  if (Number.isNaN(expiry)) return 0;

  return Math.max(0, Math.ceil((expiry - now) / 1000));
}

function getActivityIcon(type: string) {
  switch (type) {
    case "USER_CREATED":
      return Users;
    case "VOTING_ROOM_CREATED":
      return Vote;
    case "CANDIDATE_CREATED":
      return UserRound;
    default:
      return Activity;
  }
}

function getActivityLabel(type: string): string {
  switch (type) {
    case "USER_CREATED":
      return "User";
    case "VOTING_ROOM_CREATED":
      return "Voting room";
    case "CANDIDATE_CREATED":
      return "Candidate";
    default:
      return "Activity";
  }
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  loading,
}: {
  title: string;
  value: number | undefined;
  description: string;
  icon: typeof Users;
  loading: boolean;
}) {
  return (
    <Card className="min-w-0 overflow-hidden">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-muted-foreground">
              {title}
            </p>

            {loading ? (
              <div className="mt-3 h-9 w-20 animate-pulse rounded-md bg-muted" />
            ) : (
              <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums">
                {(value ?? 0).toLocaleString()}
              </p>
            )}
          </div>

          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="size-5" />
          </div>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          {description}
        </p>
      </CardContent>
    </Card>
  );
}

function SectionLoading({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="h-14 animate-pulse rounded-lg bg-muted/70"
        />
      ))}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [creationCode, setCreationCode] =
    useState<AdminCreationCode | null>(null);
  const [rooms, setRooms] = useState<NearTimeoutRoom[]>([]);
  const [activities, setActivities] = useState<RecentActivity[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [showCode, setShowCode] = useState(false);

  const hideCodeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleToggleCode() {
    if (hideCodeTimer.current) {
      clearTimeout(hideCodeTimer.current);
    }

    if (showCode) {
      setShowCode(false);
      return;
    }

    setShowCode(true);

    hideCodeTimer.current = setTimeout(() => {
      setShowCode(false);
      hideCodeTimer.current = null;
    }, 4000);
  }

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError(null);
    setCodeError(null);
    setCopyFeedback(null);

    const [statsResult, codeResult, roomsResult, activityResult] =
      await Promise.allSettled([
        adminDashboardApi.getStats(),
        adminDashboardApi.getCreationCode(),
        adminDashboardApi.getNearTimeoutRooms(),
        adminDashboardApi.getRecentActivity(),
      ]);

    let failedSections = 0;

    if (statsResult.status === "fulfilled") {
      setStats(statsResult.value);
    } else {
      failedSections += 1;
      setError("Unable to load dashboard statistics.");
    }

    if (codeResult.status === "fulfilled") {
      setCreationCode(codeResult.value);
    } else {
      failedSections += 1;
      setCodeError("Unable to retrieve the admin creation code.");
    }

    if (roomsResult.status === "fulfilled") {
      setRooms(roomsResult.value.rooms);
    } else {
      failedSections += 1;
    }

    if (activityResult.status === "fulfilled") {
      setActivities(activityResult.value.activities);
    } else {
      failedSections += 1;
    }

    if (failedSections > 0) {
      setError((previous) => {
        const messages = [
          previous,
          roomsResult.status === "rejected"
            ? "Unable to load rooms nearing timeout."
            : null,
          activityResult.status === "rejected"
            ? "Unable to load recent activity."
            : null,
        ].filter(Boolean);

        return messages.join(" ");
      });
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    const initialLoad = setTimeout(() => void loadDashboard(), 0);

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => { clearTimeout(initialLoad); window.clearInterval(timer); };
  }, [loadDashboard]);

  const remainingSeconds = creationCode
    ? getRemainingSeconds(creationCode.expiresAt, now)
    : 0;

  const codeExpired = remainingSeconds <= 0;

  
    
    async function handleCopyCode() {
        if (!creationCode || codeExpired) return;

        const code = creationCode.code;

        try {
            if (
            window.isSecureContext &&
            navigator.clipboard?.writeText
            ) {
            await navigator.clipboard.writeText(code);
            } else {
            // Fallback for browser contexts without Clipboard API.
            const textarea = document.createElement("textarea");

            textarea.value = code;
            textarea.setAttribute("readonly", "");
            textarea.style.position = "fixed";
            textarea.style.left = "-9999px";
            textarea.style.top = "0";

            document.body.appendChild(textarea);
            textarea.select();
            textarea.setSelectionRange(0, textarea.value.length);

            const copied = document.execCommand("copy");
            textarea.remove();

            if (!copied) {
                throw new Error("Fallback clipboard copy failed.");
            }
            }

            setCopyFeedback("Creation code copied.");
        } catch (error) {
            console.error("Failed to copy creation code:", error);

            setCopyFeedback(
            "Copy failed. Please select and copy the code manually.",
            );
        }
    }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Activity className="size-5" />
            </div>

            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                Dashboard
              </h2>
              <p className="text-sm text-muted-foreground">
                Monitor campus elections and manage your system.
              </p>
            </div>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => void loadDashboard(true)}
          disabled={loading || refreshing}
          className="w-full sm:w-auto"
        >
          {refreshing ? (
            <LoaderCircle className="mr-2 size-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 size-4" />
          )}
          Refresh dashboard
        </Button>
      </div>

      {/* Request errors */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Some dashboard data could not be loaded</AlertTitle>
          <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>{error}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadDashboard(true)}
              disabled={refreshing}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Statistics */}
      <section aria-label="Dashboard statistics">
        <div className="mb-3">
          <h3 className="text-base font-semibold">Election overview</h3>
          <p className="text-sm text-muted-foreground">
            Current totals from your CampusVote database.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Students"
            value={stats?.totalStudents}
            description="Students assigned the student role"
            icon={Users}
            loading={loading && !stats}
          />

          <StatCard
            title="Total Voting Rooms"
            value={stats?.totalVotingRooms}
            description="All voting rooms in the system"
            icon={Vote}
            loading={loading && !stats}
          />

          <StatCard
            title="Total Candidates"
            value={stats?.totalCandidates}
            description="Registered candidate records"
            icon={UserRound}
            loading={loading && !stats}
          />

          <StatCard
            title="Total Admins"
            value={stats?.totalAdmins}
            description="Accounts assigned the admin role"
            icon={ShieldCheck}
            loading={loading && !stats}
          />
        </div>
      </section>

      {/* Creation code */}
      <Card className="overflow-hidden border-primary/20">
        <div className="h-1 bg-primary" />

        <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <KeyRound className="size-5" />
            </div>

            <div>
              <CardTitle className="text-lg">
                Admin Creation Code
              </CardTitle>
              <CardDescription className="mt-1">
                Share this temporary code only with an authorized new administrator.
              </CardDescription>
            </div>
          </div>

          <Badge variant="outline" className="w-fit gap-1.5">
            <ShieldCheck className="size-3.5" />
            Admin only
          </Badge>
        </CardHeader>

        <CardContent className="space-y-4">
          {codeError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{codeError}</AlertDescription>
            </Alert>
          )}

          {loading && !creationCode ? (
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
          ) : creationCode ? (
            <>
              <div className="flex flex-col gap-4 rounded-xl border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Current creation code
                  </p>

                  <p
                    className={[
                      "mt-2 break-all font-mono text-3xl font-bold tracking-[0.2em] sm:text-4xl cursor-pointer flex",
                      codeExpired
                        ? "text-muted-foreground"
                        : "text-foreground",
                    ].join(" ")}
                  >
                    {showCode ? creationCode.code : "******"}

                    <Button
                        size="sm"
                        onClick={handleToggleCode}
                        variant="secondary"
                    >
                        {showCode ? <Eye/> : <EyeClosed/>}
                    </Button>
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                    <Clock className="size-4 text-muted-foreground" />

                    <span className="text-muted-foreground">
                      {codeExpired ? "Code expired" : "Expires in"}
                    </span>

                    <span
                      className={
                        codeExpired
                          ? "font-semibold text-destructive"
                          : "font-semibold tabular-nums"
                      }
                    >
                      {formatCountdown(remainingSeconds)}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Expiration: {formatDate(creationCode.expiresAt)}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col gap-2 sm:w-40">
                  <Button
                    type="button"
                    onClick={() => void handleCopyCode()}
                    disabled={codeExpired}
                  >
                    {copyFeedback === "Creation code copied." ? (
                      <Check className="mr-2 size-4" />
                    ) : (
                      <Copy className="mr-2 size-4" />
                    )}
                    Copy code
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void loadDashboard(true)}
                    disabled={refreshing}
                  >
                    <RefreshCw className="mr-2 size-4" />
                    Refresh code
                  </Button>
                </div>
              </div>

              {copyFeedback && (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-sm text-muted-foreground"
                >
                  {copyFeedback}
                </p>
              )}

              <p className="text-xs leading-relaxed text-muted-foreground">
                This code rotates with your existing five-minute TOTP
                period. Share it securely and ask the new admin to use it
                before it expires.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              The creation code is unavailable. Try refreshing the dashboard.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Lower dashboard panels */}
      <div className="grid min-w-0 gap-6 xl:grid-cols-2">
        {/* Near-timeout rooms */}
        <Card className="min-w-0">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="size-4 text-primary" />
                  Rooms nearing timeout
                </CardTitle>
                <CardDescription className="mt-1">
                  Published rooms closing within the next 24 hours.
                </CardDescription>
              </div>

              <Badge variant="outline">{rooms.length} rooms</Badge>
            </div>
          </CardHeader>

          <CardContent>
            {loading && rooms.length === 0 ? (
              <SectionLoading />
            ) : rooms.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-10 text-center">
                <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted">
                  <Check className="size-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">
                  No rooms nearing timeout
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  No published voting rooms are scheduled to close within 24 hours.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {rooms.map((room) => {
                  const endTime = room.ends_at
                    ? new Date(room.ends_at).getTime()
                    : Number.NaN;

                  const timeLeft = endTime - now;
                  const hoursLeft = Number.isFinite(timeLeft)
                    ? Math.max(0, Math.ceil(timeLeft / 3_600_000))
                    : null;

                  return (
                    <div
                      key={room.id}
                      className="flex items-start gap-3 rounded-xl border p-3"
                    >
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                        <Vote className="size-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="wrap-break-word text-sm font-semibold">
                          {room.name}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          Closes: {formatDate(room.ends_at)}
                        </p>
                      </div>

                      <Badge
                        variant="outline"
                        className="shrink-0 border-orange-500/30 text-orange-600 dark:text-orange-400"
                      >
                        {hoursLeft === null
                          ? "Closing soon"
                          : hoursLeft === 0
                            ? "Under 1h"
                            : `${hoursLeft}h left`}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card className="min-w-0">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="size-4 text-primary" />
                  Recent activity
                </CardTitle>
                <CardDescription className="mt-1">
                  Recently created user, room, and candidate records.
                </CardDescription>
              </div>

              <Badge variant="outline">{activities.length} events</Badge>
            </div>
          </CardHeader>

          <CardContent>
            {loading && activities.length === 0 ? (
              <SectionLoading />
            ) : activities.length === 0 ? (
              <div className="rounded-xl border border-dashed px-4 py-10 text-center">
                <Activity className="mx-auto mb-3 size-8 text-muted-foreground" />
                <p className="text-sm font-medium">No recent activity</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  New record creation events will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {activities.map((activity, index) => {
                  const Icon = getActivityIcon(activity.type);

                  return (
                    <div
                      key={`${activity.type}-${activity.id}`}
                      className="flex items-start gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Icon className="size-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="wrap-break-word text-sm font-medium">
                          {activity.title}
                        </p>

                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <Badge variant="secondary" className="text-[10px]">
                            {getActivityLabel(activity.type)}
                          </Badge>

                          <span className="text-xs text-muted-foreground">
                            {formatDate(activity.createdAt)}
                          </span>
                        </div>
                      </div>

                      {index === 0 && (
                        <Badge variant="outline" className="shrink-0 text-[10px]">
                          Latest
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-3 flex items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
              <AlertCircle className="size-3.5 shrink-0" />
              <span>
                This list shows record creation, not a complete audit log.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}