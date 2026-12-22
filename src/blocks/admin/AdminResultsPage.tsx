
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  RefreshCw,
  Search,
  Trophy,
  Vote,
} from "lucide-react";

import {
  resultsApi,
  type ElectionResults,
} from "@/api/results-api";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

function formatDate(value: string | null) {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not specified";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatNumber(value: number) {
  return new Intl.NumberFormat().format(value);
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

function Avatar({
  name,
  photoUrl,
}: {
  name: string;
  photoUrl: string | null;
}) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-semibold text-primary">
      {photoUrl && !imageFailed ? (
        <img
          src={photoUrl}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        initials(name)
      )}
    </div>
  );
}

function statusClass(status: string) {
  switch (status.toUpperCase()) {
    case "CLOSED":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "PUBLISHED":
      return "border-primary/30 bg-primary/10 text-primary";
    case "DRAFT":
      return "border-border bg-muted text-muted-foreground";
    default:
      return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300";
  }
}

function ResultsHero({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl border bg-primary p-6 text-primary-foreground sm:p-9">
      <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-primary-foreground/10 blur-2xl" />

      <div className="relative space-y-4">
        {children}
        <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-2xl text-sm opacity-80 sm:text-base">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function AdminResultsPage() {
  const [rooms, setRooms] = useState<ElectionResults[]>([]);
  const [selected, setSelected] = useState<ElectionResults | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await resultsApi.getAdminResults();
      setRooms(data);

      setSelected((current) => {
        if (!current) return null;

        return (
          data.find((item) => item.room.id === current.room.id) ?? current
        );
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load election results.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void loadRooms(), 0);
    return () => clearTimeout(timer);
  }, [loadRooms]);

  async function openRoom(roomId: number) {
    setDetailLoading(true);
    setError("");
    setNotice("");

    try {
      const detail = await resultsApi.getAdminRoomResults(roomId);
      setSelected(detail);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the selected room.",
      );
    } finally {
      setDetailLoading(false);
    }
  }

  async function togglePublication() {
    if (!selected || actionLoading) return;

    const roomId = selected.room.id;
    const wasPublished = selected.room.results_published;
    const isClosed = selected.room.status.toUpperCase() === "CLOSED";

    if (!wasPublished && !isClosed) {
      setError("Only closed voting rooms can have results published.");
      return;
    }

    const confirmed = window.confirm(
      wasPublished
        ? "Unpublish these results? Students will no longer be able to view them."
        : "Publish these results so eligible students can view them?",
    );

    if (!confirmed) return;

    setActionLoading(true);
    setError("");
    setNotice("");

    try {
      if (wasPublished) {
        await resultsApi.unpublish(roomId);
      } else {
        await resultsApi.publish(roomId);
      }

      const [detail, list] = await Promise.all([
        resultsApi.getAdminRoomResults(roomId),
        resultsApi.getAdminResults(),
      ]);

      setSelected(detail);
      setRooms(list);

      setNotice(
        wasPublished
          ? "Results have been unpublished successfully."
          : "Results have been published successfully.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update publication status.",
      );
    } finally {
      setActionLoading(false);
    }
  }

  const filteredRooms = rooms.filter((item) =>
    item.room.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  if (selected) {
    const isPublished = selected.room.results_published;
    const isClosed = selected.room.status.toUpperCase() === "CLOSED";

    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="ghost"
            className="-ml-3"
            onClick={() => {
              setSelected(null);
              setError("");
              setNotice("");
            }}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            All election results
          </Button>

          <Button
            variant="outline"
            onClick={() => void openRoom(selected.room.id)}
            disabled={detailLoading}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${
                detailLoading ? "animate-spin" : ""
              }`}
            />
            Refresh
          </Button>
        </div>

        <ResultsHero
          title={selected.room.name}
          description={
            selected.room.description ||
            "Review the election results and manage their publication."
          }
        >
          <div className="flex flex-wrap gap-2">
            <Badge
              variant="secondary"
              className="border border-primary-foreground/20 bg-primary-foreground/10 text-primary-foreground"
            >
              Admin results
            </Badge>

            <Badge
              variant="secondary"
              className="border border-primary-foreground/20 bg-primary-foreground/10 text-primary-foreground"
            >
              {selected.room.status}
            </Badge>

            <Badge
              variant="secondary"
              className="border border-primary-foreground/20 bg-primary-foreground/10 text-primary-foreground"
            >
              {isPublished ? "Published" : "Unpublished"}
            </Badge>
          </div>
        </ResultsHero>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Action failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {notice && (
          <Alert>
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Updated successfully</AlertTitle>
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        )}

        <Card className="rounded-2xl">
          <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div>
              <p className="font-semibold">
                {isPublished
                  ? "Results are visible to eligible students"
                  : "Results are not published"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {isPublished
                  ? "Unpublish them to remove student access."
                  : isClosed
                    ? "This room is closed and ready for publication."
                    : "Close the voting room before publishing results."}
              </p>
            </div>

            <Button
              disabled={actionLoading || (!isPublished && !isClosed)}
              onClick={() => void togglePublication()}
              variant={isPublished ? "outline" : "default"}
              className="shrink-0"
            >
              {actionLoading ? (
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
              ) : isPublished ? (
                <EyeOff className="mr-2 h-4 w-4" />
              ) : (
                <Eye className="mr-2 h-4 w-4" />
              )}

              {isPublished ? "Unpublish results" : "Publish results"}
            </Button>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="rounded-2xl">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <Vote className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total votes</p>
                <p className="text-2xl font-bold tabular-nums">
                  {formatNumber(selected.total_votes)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="rounded-xl bg-accent p-3 text-accent-foreground">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Positions</p>
                <p className="text-2xl font-bold tabular-nums">
                  {selected.positions.length}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="rounded-xl bg-muted p-3 text-foreground">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Winning entries</p>
                <p className="text-2xl font-bold tabular-nums">
                  {selected.positions.reduce(
                    (total, position) =>
                      total + position.winners.length,
                    0,
                  )}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          {selected.positions
            .slice()
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((position) => (
              <Card key={position.id} className="rounded-2xl">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg">
                        {position.name}
                      </CardTitle>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatNumber(position.total_votes)} votes recorded
                      </p>
                    </div>

                    <Badge variant="secondary">
                      {position.candidates.length} candidates
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-5">
                  <div className="rounded-xl bg-accent/50 p-4">
                    <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                      <Trophy className="h-4 w-4 text-primary" />
                      {position.winners.length > 1
                        ? "Joint winners"
                        : "Winner"}
                    </p>

                    {position.winners.length > 0 ? (
                      <div className="space-y-4">
                        {position.winners.map((winner) => (
                          <div
                            key={winner.id}
                            className="flex items-center gap-3"
                          >
                            <Avatar
                              name={winner.student_name}
                              photoUrl={winner.photo_url}
                            />

                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold">
                                {winner.student_name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                MUB ID: {winner.mub_id}
                              </p>
                            </div>

                            <div className="text-right">
                              <p className="font-bold tabular-nums">
                                {formatNumber(winner.vote_count)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {winner.percentage.toFixed(1)}%
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No winner — no votes were recorded.
                      </p>
                    )}
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold">
                      Candidate rankings
                    </h3>

                    {position.candidates.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No candidate entries.
                      </p>
                    ) : (
                      position.candidates.map((candidate, index) => (
                        <div key={candidate.id} className="space-y-2">
                          <div className="flex items-center gap-3">
                            <span className="w-5 text-center text-sm text-muted-foreground">
                              {index + 1}
                            </span>

                            <Avatar
                              name={candidate.student_name}
                              photoUrl={candidate.photo_url}
                            />

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">
                                {candidate.student_name}
                                {candidate.is_winner && (
                                  <Badge className="ml-2">Winner</Badge>
                                )}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {candidate.mub_id}
                              </p>
                            </div>

                            <div className="text-right">
                              <p className="text-sm font-semibold tabular-nums">
                                {formatNumber(candidate.vote_count)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {candidate.percentage.toFixed(1)}%
                              </p>
                            </div>
                          </div>

                          <Progress
                            value={Math.max(
                              0,
                              Math.min(100, candidate.percentage),
                            )}
                            className="ml-8 h-2 w-[calc(100%-2rem)]"
                          />
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-primary">
            Administration
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            Election results
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Review election outcomes and control publication for students.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={() => void loadRooms()}
          disabled={loading}
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${
              loading ? "animate-spin" : ""
            }`}
          />
          Refresh results
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Unable to load results</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="rounded-2xl">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="rounded-xl bg-primary/10 p-3 text-primary">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Election rooms</p>
              <p className="text-2xl font-bold tabular-nums">
                {rooms.length}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="rounded-xl bg-accent p-3 text-accent-foreground">
              <Eye className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Published</p>
              <p className="text-2xl font-bold tabular-nums">
                {
                  rooms.filter((item) => item.room.results_published)
                    .length
                }
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="rounded-xl bg-muted p-3 text-foreground">
              <Vote className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total votes</p>
              <p className="text-2xl font-bold tabular-nums">
                {formatNumber(
                  rooms.reduce(
                    (total, item) => total + item.total_votes,
                    0,
                  ),
                )}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search election rooms..."
          className="pl-9"
        />
      </div>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} className="rounded-2xl">
              <CardContent className="space-y-4 p-5">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredRooms.length === 0 ? (
        <Card className="rounded-2xl border-dashed">
          <CardContent className="flex flex-col items-center px-6 py-12 text-center">
            <Trophy className="mb-3 h-8 w-8 text-muted-foreground" />
            <h3 className="font-semibold">No election results found</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {search
                ? "Try searching for another room."
                : "Election rooms will appear here when results are available."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredRooms.map((item) => (
            <Card
              key={item.room.id}
              className="rounded-2xl transition-shadow hover:shadow-md"
            >
              <CardContent className="space-y-5 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Trophy className="h-5 w-5" />
                  </div>

                  <div className="flex flex-wrap justify-end gap-2">
                    <Badge
                      variant="outline"
                      className={statusClass(item.room.status)}
                    >
                      {item.room.status}
                    </Badge>

                    <Badge
                      variant={
                        item.room.results_published
                          ? "default"
                          : "secondary"
                      }
                    >
                      {item.room.results_published
                        ? "Published"
                        : "Unpublished"}
                    </Badge>
                  </div>
                </div>

                <div>
                  <h2 className="line-clamp-2 text-lg font-bold">
                    {item.room.name}
                  </h2>
                  <p className="mt-2 line-clamp-2 min-h-10 text-sm text-muted-foreground">
                    {item.room.description || "No description provided."}
                  </p>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Total votes</p>
                    <p className="mt-1 text-xl font-bold tabular-nums">
                      {formatNumber(item.total_votes)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">Positions</p>
                    <p className="mt-1 text-xl font-bold tabular-nums">
                      {item.positions.length}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">Ends</p>
                    <p className="mt-1 text-sm font-medium">
                      {formatDate(item.room.ends_at)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">Winners</p>
                    <p className="mt-1 text-sm font-medium">
                      {item.positions.reduce(
                        (total, position) =>
                          total + position.winners.length,
                        0,
                      )}
                    </p>
                  </div>
                </div>

                <Button
                  className="w-full"
                  onClick={() => void openRoom(item.room.id)}
                  disabled={detailLoading}
                >
                  {detailLoading && (
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  View results and manage
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}