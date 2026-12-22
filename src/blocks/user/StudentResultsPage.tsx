
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Award,
  CalendarDays,
  CircleHelp,
  LoaderCircle,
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
  if (!value) return "Date not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date not specified";
  }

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

function CandidateAvatar({
  name,
  photoUrl,
  size = "md",
}: {
  name: string;
  photoUrl: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const [imageFailed, setImageFailed] = useState(false);

  const sizeClass = {
    sm: "h-10 w-10 text-xs",
    md: "h-14 w-14 text-sm",
    lg: "h-20 w-20 text-lg",
  }[size];

  return (
    <div
      className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-background bg-primary/10 font-semibold text-primary`}
    >
      {photoUrl && !imageFailed ? (
        <img
          src={photoUrl}
          alt={name}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        initials(name)
      )}
    </div>
  );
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

      <div className="relative max-w-3xl space-y-4">
        <Badge
          variant="secondary"
          className="border border-primary-foreground/20 bg-primary-foreground/10 text-primary-foreground"
        >
          <Trophy className="mr-1 h-3 w-3" />
          Election results
        </Badge>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {title}
        </h1>

        <p className="text-sm leading-6 opacity-80 sm:text-base">
          {description}
        </p>

        {children}
      </div>
    </div>
  );
}

export default function StudentResultsPage() {
  const [rooms, setRooms] = useState<ElectionResults[]>([]);
  const [selected, setSelected] = useState<ElectionResults | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await resultsApi.getStudentResults();
      setRooms(data);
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

  async function openResults(roomId: number) {
    setDetailLoading(true);
    setError("");

    try {
      const data = await resultsApi.getStudentRoomResults(roomId);
      setSelected(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load these results.",
      );
    } finally {
      setDetailLoading(false);
    }
  }

  const filteredRooms = rooms.filter((item) =>
    item.room.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  if (selected) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <Button
          variant="ghost"
          className="-ml-3"
          onClick={() => {
            setSelected(null);
            setError("");
          }}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          All results
        </Button>

        <ResultsHero
          title={selected.room.name}
          description={
            selected.room.description ||
            "Here are the official results for this election."
          }
        >
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm opacity-90">
            <span className="flex items-center gap-2">
              <Vote className="h-4 w-4" />
              {formatNumber(selected.total_votes)} total votes
            </span>

            <span className="flex items-center gap-2">
              <Award className="h-4 w-4" />
              {selected.positions.length} positions
            </span>

            <span className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4" />
              Ended {formatDate(selected.room.ends_at)}
            </span>
          </div>
        </ResultsHero>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Could not load results</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {selected.positions
            .slice()
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((position) => (
              <Card key={position.id} className="overflow-hidden rounded-2xl">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg">
                        {position.name}
                      </CardTitle>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatNumber(position.total_votes)} votes
                      </p>
                    </div>

                    <Trophy className="h-5 w-5 text-primary" />
                  </div>
                </CardHeader>

                <CardContent className="space-y-5">
                  {position.winners.length > 0 ? (
                    <div className="rounded-xl bg-accent/50 p-4">
                      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-accent-foreground">
                        <Award className="h-4 w-4" />
                        {position.winners.length > 1
                          ? "Joint winners"
                          : "Winner"}
                      </div>

                      <div className="space-y-4">
                        {position.winners.map((winner) => (
                          <div
                            key={winner.id}
                            className="flex items-center gap-3"
                          >
                            <CandidateAvatar
                              name={winner.student_name}
                              photoUrl={winner.photo_url}
                              size="lg"
                            />

                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold">
                                {winner.student_name}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                MUB ID: {winner.mub_id}
                              </p>
                              <p className="mt-1 text-sm font-medium text-primary">
                                {formatNumber(winner.vote_count)} votes ·{" "}
                                {winner.percentage.toFixed(1)}%
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-muted/60 p-5 text-center">
                      <CircleHelp className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
                      <p className="font-medium">No winner</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        No votes were recorded for this position.
                      </p>
                    </div>
                  )}

                  <Separator />

                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold">
                      Candidate standings
                    </h3>

                    {position.candidates.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No candidate results available.
                      </p>
                    ) : (
                      position.candidates.map((candidate) => (
                        <div key={candidate.id} className="space-y-2">
                          <div className="flex items-center gap-3">
                            <CandidateAvatar
                              name={candidate.student_name}
                              photoUrl={candidate.photo_url}
                              size="sm"
                            />

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">
                                {candidate.student_name}
                                {candidate.is_winner && (
                                  <Badge className="ml-2">Winner</Badge>
                                )}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatNumber(candidate.vote_count)} votes
                              </p>
                            </div>

                            <span className="text-sm font-semibold tabular-nums">
                              {candidate.percentage.toFixed(1)}%
                            </span>
                          </div>

                          <Progress
                            value={Math.max(
                              0,
                              Math.min(100, candidate.percentage),
                            )}
                            className="h-2"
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
    <div className="mx-auto max-w-6xl space-y-6">
      <ResultsHero
        title="Every vote tells a story."
        description="Discover the winners and see how your university elections turned out."
      >
        <div className="flex items-center gap-2 pt-1 text-sm opacity-90">
          <Award className="h-4 w-4" />
          {formatNumber(rooms.length)} published elections
        </div>
      </ResultsHero>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadRooms()}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold">Published elections</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Explore final results from elections you can access.
          </p>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search elections..."
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} className="rounded-2xl">
              <CardContent className="space-y-4 p-5">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-14 w-2/3" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredRooms.length === 0 ? (
        <Card className="rounded-2xl border-dashed">
          <CardContent className="flex flex-col items-center px-6 py-12 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Trophy className="h-7 w-7" />
            </div>

            <h3 className="font-semibold">
              {search ? "No matching elections" : "No published results yet"}
            </h3>

            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              {search
                ? "Try a different election name."
                : "Once results are published, they will appear here."}
            </p>

            {search && (
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => setSearch("")}
              >
                Clear search
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredRooms.map((item) => {
            const winners = item.positions.flatMap((position) =>
              position.winners.map((winner) => ({
                ...winner,
                positionName: position.name,
              })),
            );

            return (
              <Card
                key={item.room.id}
                className="group overflow-hidden rounded-2xl transition-all hover:-translate-y-1 hover:shadow-lg"
              >
                <CardContent className="space-y-5 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Trophy className="h-5 w-5" />
                    </div>
                    <Badge variant="secondary">Published</Badge>
                  </div>

                  <div>
                    <h3 className="line-clamp-2 text-lg font-bold">
                      {item.room.name}
                    </h3>
                    <p className="mt-2 line-clamp-2 min-h-10 text-sm text-muted-foreground">
                      {item.room.description ||
                        "View the official election results."}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Vote className="h-3.5 w-3.5" />
                      {formatNumber(item.total_votes)} votes
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5" />
                      {item.positions.length} positions
                    </span>
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {formatDate(item.room.ends_at)}
                    </span>
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="mb-2 text-xs text-muted-foreground">
                        Election winners
                      </p>

                      <div className="flex items-center pl-1">
                        {winners.length === 0 ? (
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                            <Trophy className="h-5 w-5 text-muted-foreground" />
                          </div>
                        ) : (
                          <>
                            {winners.slice(0, 3).map((winner, index) => (
                              <div
                                key={`${winner.id}-${winner.positionName}-${index}`}
                                className={index === 0 ? "" : "-ml-3"}
                                title={`${winner.student_name} — ${winner.positionName}`}
                              >
                                <CandidateAvatar
                                  name={winner.student_name}
                                  photoUrl={winner.photo_url}
                                  size="md"
                                />
                              </div>
                            ))}

                            {winners.length > 3 && (
                              <div className="-ml-3 flex h-14 w-14 items-center justify-center rounded-full border-2 border-background bg-muted text-xs font-semibold">
                                +{winners.length - 3}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <Button
                      size="sm"
                      className="shrink-0"
                      disabled={detailLoading}
                      onClick={() => void openResults(item.room.id)}
                    >
                      {detailLoading && (
                        <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      View results
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}