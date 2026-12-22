import { useElectionBoundary } from "@/lib/use-election-boundary"
import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  RefreshCw,
  Vote,
  WalletCards,
} from "lucide-react"

import {
  studentVotingApi,
  type StudentVotingRoom,
} from "@/api/student-voting-api"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type ElectionCategory = "Voting open" | "Upcoming" | "Ended" | "Not available"

type CategorizedRoom = {
  room: StudentVotingRoom
  category: ElectionCategory
}

function getElectionCategory(
  room: StudentVotingRoom,
  now: number
): ElectionCategory {
  const status = room.status.toUpperCase()

  const startTime = room.starts_at ? new Date(room.starts_at).getTime() : null

  const endTime = room.ends_at ? new Date(room.ends_at).getTime() : null

  if (
    status === "CLOSED" ||
    (endTime !== null && Number.isFinite(endTime) && endTime < now)
  ) {
    return "Ended"
  }

  if (room.can_vote) {
    return "Voting open"
  }

  if (startTime !== null && Number.isFinite(startTime) && startTime > now) {
    return "Upcoming"
  }

  return "Not available"
}

function formatDate(value: string | null): string {
  if (!value) {
    return "Date unavailable"
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable"
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
}

function getCategoryStyle(category: ElectionCategory): string {
  switch (category) {
    case "Voting open":
      return "border-primary/25 bg-primary/10 text-primary"

    case "Upcoming":
      return "border-secondary bg-secondary text-secondary-foreground"

    case "Ended":
      return "border-border bg-muted text-muted-foreground"

    default:
      return "border-border bg-card text-muted-foreground"
  }
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string
  value: number
  description: string
  icon: typeof Vote
}) {
  return (
    <Card className="min-w-0 border-border bg-card shadow-sm transition-colors hover:border-primary/30">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>

            <p className="mt-2 text-3xl font-bold tracking-tight text-card-foreground">
              {value}
            </p>
          </div>

          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Icon className="size-5" aria-hidden="true" />
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </CardContent>
    </Card>
  )
}

export default function StudentDashboardPage() {
  const navigate = useNavigate()

  const [rooms, setRooms] = useState<StudentVotingRoom[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadRooms = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    setError(null)

    try {
      const data = await studentVotingApi.getRooms()
      setRooms(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load voting rooms. Please try again."
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => void loadRooms(), 0)
    return () => clearTimeout(timer)
  }, [loadRooms])

  const [now, setNow] = useState(() => Date.now())
  useElectionBoundary(rooms, async () => {
    setNow(Date.now())
    await loadRooms(true)
  })

  const categorizedRooms: CategorizedRoom[] = rooms.map((room) => ({
    room,
    category: getElectionCategory(room, now),
  }))

  const openCount = categorizedRooms.filter(
    ({ category }) => category === "Voting open"
  ).length

  const upcomingCount = categorizedRooms.filter(
    ({ category }) => category === "Upcoming"
  ).length

  const endedCount = categorizedRooms.filter(
    ({ category }) => category === "Ended"
  ).length

  const priority: Record<ElectionCategory, number> = {
    "Voting open": 0,
    Upcoming: 1,
    "Not available": 2,
    Ended: 3,
  }

  const displayedRooms = [...categorizedRooms]
    .sort((a, b) => {
      const categoryDifference = priority[a.category] - priority[b.category]

      if (categoryDifference !== 0) {
        return categoryDifference
      }

      const startA = a.room.starts_at
        ? new Date(a.room.starts_at).getTime()
        : Number.MAX_SAFE_INTEGER

      const startB = b.room.starts_at
        ? new Date(b.room.starts_at).getTime()
        : Number.MAX_SAFE_INTEGER

      return (
        (Number.isFinite(startA) ? startA : Number.MAX_SAFE_INTEGER) -
        (Number.isFinite(startB) ? startB : Number.MAX_SAFE_INTEGER)
      )
    })
    .slice(0, 6)

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 pb-8">
      {/* Welcome section */}
      <section className="relative isolate overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -top-20 -right-12 -z-10 size-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 -z-10 size-48 rounded-full bg-sparkles/10 blur-3xl" />

        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <Badge
              variant="outline"
              className="mb-4 border-primary/20 bg-primary/10 text-primary"
            >
              <Vote className="mr-1.5 size-3.5" />
              Student dashboard
            </Badge>

            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
              Every voice matters.
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
              Stay connected with campus elections, explore your voting
              opportunities, and make your vote count.
            </p>
          </div>

          <Button
            onClick={() => navigate("/student/voting-rooms")}
            className="shrink-0"
          >
            Explore elections
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </div>
      </section>

      {/* Election overview */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Your election overview
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              A quick look at the elections available to you.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadRooms(true)}
            disabled={loading || refreshing}
          >
            {refreshing ? (
              <LoaderCircle className="mr-2 size-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 size-4" />
            )}
            Refresh
          </Button>
        </div>

        {error && !loading && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />

              <div>
                <p className="font-medium text-foreground">
                  Could not load your elections
                </p>

                <p className="mt-1 text-sm break-words text-muted-foreground">
                  {error}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadRooms(true)}
              disabled={refreshing}
            >
              Try again
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total elections"
            value={loading ? 0 : rooms.length}
            description="Voting rooms returned for your account"
            icon={WalletCards}
          />

          <StatCard
            title="Available to vote"
            value={loading ? 0 : openCount}
            description="Rooms where voting is currently allowed"
            icon={Vote}
          />

          <StatCard
            title="Upcoming"
            value={loading ? 0 : upcomingCount}
            description="Elections scheduled to start later"
            icon={CalendarDays}
          />

          <StatCard
            title="Ended"
            value={loading ? 0 : endedCount}
            description="Elections that have reached their end"
            icon={CheckCircle2}
          />
        </div>
      </section>

      {/* Election feed */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Election feed
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Voting opportunities and upcoming campus elections.
            </p>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/student/voting-rooms")}
          >
            View all
            <ArrowRight className="ml-2 size-4" />
          </Button>
        </div>

        {loading ? (
          <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card">
            <LoaderCircle className="size-8 animate-spin text-primary" />

            <p className="text-sm text-muted-foreground">
              Loading your elections...
            </p>
          </div>
        ) : !error && displayedRooms.length === 0 ? (
          <Card className="border-dashed border-border bg-card">
            <CardContent className="flex flex-col items-center px-6 py-12 text-center">
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Vote className="size-7" />
              </div>

              <h3 className="text-lg font-semibold text-card-foreground">
                No elections available yet
              </h3>

              <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                When voting rooms become available to you, they will appear
                here. Check back later for campus election updates.
              </p>

              <Button
                variant="outline"
                className="mt-5"
                onClick={() => void loadRooms(true)}
                disabled={refreshing}
              >
                {refreshing ? (
                  <LoaderCircle className="mr-2 size-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 size-4" />
                )}
                Check again
              </Button>
            </CardContent>
          </Card>
        ) : !error ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {displayedRooms.map(({ room, category }) => (
              <Card
                key={room.id}
                className="group min-w-0 overflow-hidden border-border bg-card shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
              >
                <div className="h-1 bg-gradient-to-r from-primary via-primary/70 to-sparkles" />

                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle className="text-base leading-6 break-words text-card-foreground">
                        {room.name}
                      </CardTitle>

                      <p className="mt-2 line-clamp-2 text-sm leading-5 text-muted-foreground">
                        {room.description ||
                          "Take part in your campus election."}
                      </p>
                    </div>

                    <Badge
                      variant="outline"
                      className={`shrink-0 ${getCategoryStyle(category)}`}
                    >
                      {category}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 rounded-xl bg-muted/60 p-3 sm:grid-cols-2">
                    <div className="flex min-w-0 items-start gap-2">
                      <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" />

                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Starts</p>

                        <p className="mt-1 text-sm font-medium break-words text-foreground">
                          {formatDate(room.starts_at)}
                        </p>
                      </div>
                    </div>

                    <div className="flex min-w-0 items-start gap-2">
                      <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" />

                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Ends</p>

                        <p className="mt-1 text-sm font-medium break-words text-foreground">
                          {formatDate(room.ends_at)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <Button
                    className="w-full"
                    variant={category === "Voting open" ? "default" : "outline"}
                    onClick={() => navigate("/student/voting-rooms")}
                  >
                    {category === "Voting open" ? "Go vote" : "View election"}

                    <ArrowRight className="ml-2 size-4 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : null}

        {!loading && !error && rooms.length > 6 && (
          <div className="flex justify-center pt-2">
            <Button
              variant="outline"
              onClick={() => navigate("/student/voting-rooms")}
            >
              View all {rooms.length} elections
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </div>
        )}
      </section>
    </div>
  )
}
