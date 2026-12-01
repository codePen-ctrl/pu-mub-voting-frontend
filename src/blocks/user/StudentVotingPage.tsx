
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock3,
  GraduationCap,
  LoaderCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Vote,
} from "lucide-react";

import { studentVotingApi } from "@/api/student-voting-api";
import type {
  StudentVotingRoom,
  StudentVotingRoomDetails,
  VotingCandidate,
} from "@/api/student-voting-api";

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
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

type Section = "Dashboard" | "Voting Rooms" | "Results" | "Settings";

function formatDate(value?: string | null): string {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function getCandidatePhotos(candidate: VotingCandidate): string[] {
  const photos = (candidate.photos ?? [])
    .map((photo) => {
      if (typeof photo === "string") return photo;
      return photo.photo_url ?? photo.url ?? "";
    })
    .filter(Boolean);

  return [
    ...new Set([
      ...(candidate.photo_url ? [candidate.photo_url] : []),
      ...photos,
    ]),
  ];
}

function RoomCard({
  room,
  onOpen,
}: {
  room: StudentVotingRoom;
  onOpen: (room: StudentVotingRoom) => void;
}) {
  const canVote = room.can_vote;

  return (
    <Card className="group overflow-hidden rounded-2xl border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
      <div className="h-1 bg-primary" />

      <CardContent className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Vote className="size-5" />
          </div>

          <Badge
            variant="outline"
            className={
              canVote
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                : ""
            }
          >
            {canVote ? "Voting open" : room.status}
          </Badge>
        </div>

        <h3 className="mt-4 text-lg font-semibold tracking-tight">
          {room.name}
        </h3>

        <p className="mt-2 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted-foreground">
          {room.description ||
            "Take part in your university election and make your voice count."}
        </p>

        <Separator className="my-4" />

        <div className="space-y-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Clock3 className="size-3.5 shrink-0" />
            <span>Starts: {formatDate(room.starts_at)}</span>
          </div>

          <div className="flex items-center gap-2">
            <Clock3 className="size-3.5 shrink-0" />
            <span>Ends: {formatDate(room.ends_at)}</span>
          </div>
        </div>

        <Button
          className="mt-5 w-full gap-2"
          variant={canVote ? "default" : "outline"}
          onClick={() => onOpen(room)}
        >
          View election
          <ChevronRight className="size-4" />
        </Button>
      </CardContent>
    </Card>
  );
}


function CandidateCard({
  candidate,
  selected,
  disabled,
  alreadyVoted,
  onSelect,
}: {
  candidate: VotingCandidate;
  selected: boolean;
  disabled: boolean;
  alreadyVoted: boolean;
  onSelect: () => void;
}) {
  const photos = getCandidatePhotos(candidate);
  const [activePhoto, setActivePhoto] = useState(0);
  const [photoViewerOpen, setPhotoViewerOpen] = useState(false);

  useEffect(() => {
    setActivePhoto(0);
    setPhotoViewerOpen(false);
  }, [candidate.id]);

  const photo = photos[activePhoto] ?? photos[0];

  return (
    <>
      <Card
        className={[
          "mt-0 overflow-hidden rounded-2xl border bg-card transition-all duration-200",
          selected
            ? "border-primary ring-2 ring-ring/30"
            : "border-border hover:border-primary/40",
        ].join(" ")}
      >
        <div className="relative overflow-hidden bg-muted">
          {photo ? (
            <button
              type="button"
              onClick={() => setPhotoViewerOpen(true)}
              className="block w-full cursor-zoom-in"
              aria-label={`View ${candidate.student_name}'s photo fullscreen`}
            >
              <img
                src={photo}
                alt={candidate.student_name}
                className="aspect-[4/3] w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                loading="lazy"
              />
            </button>
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center bg-primary/5">
              <GraduationCap className="size-14 text-primary/50" />
            </div>
          )}

          {selected && (
            <div className="pointer-events-none absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
              <CheckCircle2 className="size-5" />
            </div>
          )}
        </div>

        {photos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto px-3 pt-3">
            {photos.map((src, index) => (
              <button
                key={`${src}-${index}`}
                type="button"
                onClick={() => {
                  setActivePhoto(index);
                }}
                className={[
                  "size-12 shrink-0 overflow-hidden rounded-lg border-2 transition",
                  index === activePhoto
                    ? "border-primary"
                    : "border-transparent opacity-70 hover:opacity-100",
                ].join(" ")}
                aria-label={`View candidate photo ${index + 1} fullscreen`}
              >
                <img
                  src={src}
                  alt=""
                  className="size-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        <CardContent className="p-4">
          <h3 className="font-semibold">{candidate.student_name}</h3>

          <p className="mt-1 text-xs text-muted-foreground">
            Student ID: {candidate.mub_id}
          </p>

          <Button
            type="button"
            variant={selected ? "default" : "outline"}
            className="mt-4 w-full"
            disabled={disabled || alreadyVoted}
            onClick={onSelect}
          >
            {alreadyVoted
              ? "Already voted"
              : selected
                ? "Selected"
                : "Select candidate"}
          </Button>
        </CardContent>
      </Card>

      <Dialog
        open={photoViewerOpen}
        onOpenChange={setPhotoViewerOpen}
      >
        <DialogContent className="flex h-[100dvh] w-screen max-w-none flex-col items-center justify-center rounded-none border-0 bg-black/95 p-4 sm:max-w-none">
          <DialogHeader className="sr-only">
            <DialogTitle>
              {candidate.student_name}'s photo
            </DialogTitle>

            <DialogDescription>
              Full-screen candidate photo. Close this dialog to return
              to the candidate card.
            </DialogDescription>
          </DialogHeader>

          {photo && (
            <img
              src={photo}
              alt={candidate.student_name}
              className="max-h-[85dvh] max-w-full object-contain"
            />
          )}

          <p className="text-center text-sm text-white/80">
            {candidate.student_name}
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function StudentVotingPage() {
  const [section, setSection] = useState<Section>("Dashboard");
  const [rooms, setRooms] = useState<StudentVotingRoom[]>([]);
  const [details, setDetails] =
    useState<StudentVotingRoomDetails | null>(null);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [positionId, setPositionId] = useState<number | null>(null);
  const [candidateId, setCandidateId] = useState<number | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [votedCandidateIds, setVotedCandidateIds] = useState<number[]>([]);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await studentVotingApi.getRooms();
      console.log(result);
      setRooms(result);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  
  const openRoom = async (room: StudentVotingRoom) => {
    setSelectedRoomId(room.id);
    setDetails(null);
    setPositionId(null);
    setCandidateId(null);
    setVotedCandidateIds([]);
    setSuccessMessage("");
    setError("");
    setDetailLoading(true);

    try {
      const [roomData, statusData] = await Promise.all([
        studentVotingApi.getRoom(room.id),
        studentVotingApi.getStatus(room.id),
      ]);

      // The backend returns candidate IDs already voted for in this room.
      // The assertion keeps this compatible if the API type hasn't been updated yet.
      const statusWithVotedCandidates = statusData as
        typeof statusData & {
          voted_candidate_ids?: number[];
        };

      const votedIds = Array.isArray(
        statusWithVotedCandidates.voted_candidate_ids,
      )
        ? statusWithVotedCandidates.voted_candidate_ids
            .map(Number)
            .filter((id) => Number.isInteger(id) && id > 0)
        : [];

      setVotedCandidateIds([...new Set(votedIds)]);

      const positions = roomData.positions.map((position) => {
        const statusPosition = statusData.positions.find(
          (item) => item.id === position.id,
        );

        return {
          ...position,
          has_voted:
            statusPosition?.has_voted ?? position.has_voted,
        };
      });

      setDetails({
        ...roomData,
        room: {
          ...roomData.room,
          id: room.id,
          name: room.name,
          description: room.description,
          starts_at: room.starts_at,
          ends_at: room.ends_at,
          can_vote: statusData.can_vote,
        },
        positions,
      });

      setPositionId(positions[0]?.id ?? null);

      setSection("Voting Rooms");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  };

  const selectedPosition = useMemo(
    () =>
      details?.positions.find(
        (position) => position.id === positionId,
      ) ?? null,
    [details, positionId],
  );

  const filteredRooms = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return rooms;

    return rooms.filter((room) =>
      `${room.name} ${room.description ?? ""}`
        .toLowerCase()
        .includes(query),
    );
  }, [rooms, search]);

  const openPosition = (id: number) => {
    setPositionId(id);
    setCandidateId(null);
    setSuccessMessage("");
  };

  const submitVote = async () => {
    if (
      !details ||
      selectedRoomId === null ||
      !Number.isInteger(selectedRoomId) ||
      selectedRoomId <= 0 ||
      positionId === null ||
      candidateId === null ||
      !selectedPosition ||
      voting
    ) {
      return;
    }

    const positionName = selectedPosition.name;
    const roomId = selectedRoomId;

    setVoting(true);
    setError("");
    setSuccessMessage("");

    try {
      await studentVotingApi.submitVote(
        roomId,
        candidateId,
        positionId,
      );

      setConfirmOpen(false);
      setCandidateId(null);
      setSuccessMessage(
        `Your vote for ${positionName} was submitted successfully.`,
      );

      const selectedRoom = rooms.find(
        (room) => room.id === roomId,
      );

      await Promise.all([
        selectedRoom
          ? openRoom(selectedRoom)
          : Promise.resolve(),
        loadRooms(),
      ]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setVoting(false);
    }
  };

  const goToSection = (next: Section) => {
    setSection(next);

    if (next !== "Voting Rooms") {
      setDetails(null);
      setSelectedRoomId(null);
      setPositionId(null);
      setCandidateId(null);
      setSuccessMessage("");
      setVotedCandidateIds([]);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Unable to complete request</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setError("");

                  if (details && selectedRoomId !== null) {
                    const selectedRoom = rooms.find(
                      (room) => room.id === selectedRoomId,
                    );

                    if (selectedRoom) {
                      void openRoom(selectedRoom);
                    } else {
                      void loadRooms();
                    }
                  } else {
                    void loadRooms();
                  }
                }}
              >
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {successMessage && (
          <Alert className="border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="size-4" />
            <AlertTitle>Vote submitted</AlertTitle>
            <AlertDescription>{successMessage}</AlertDescription>
          </Alert>
        )}

        {details ? (
          <section className="space-y-6">
            <Button
              variant="ghost"
              className="-ml-3 gap-2"
              onClick={() => {
                setDetails(null);
                setPositionId(null);
                setSelectedRoomId(null);
                setCandidateId(null);
                setSuccessMessage("");
                setSection("Voting Rooms");
              }}
            >
              <ArrowLeft className="size-4" />
              Back to voting rooms
            </Button>

            <div className="relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground shadow-xl sm:p-8">
              <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full border-[35px] border-current/10" />

              <div className="relative flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <Badge
                    variant="outline"
                    className="border-current/25 text-current"
                  >
                    Election room
                  </Badge>

                  <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                    {details.room.name}
                  </h1>

                  <p className="mt-2 text-sm leading-6 opacity-85">
                    {details.room.description ||
                      "Review the candidates and choose your preferred representative."}
                  </p>
                </div>

                <div className="rounded-2xl border border-current/20 bg-black/5 p-4">
                  <Vote className="size-7" />

                  <p className="mt-2 text-sm font-semibold">
                    {details.positions.filter((p) => p.has_voted).length}/
                    {details.positions.length}
                  </p>

                  <p className="text-xs opacity-80">Positions voted</p>
                </div>
              </div>
            </div>

            {detailLoading ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3].map((item) => (
                  <Skeleton key={item} className="h-64 rounded-2xl" />
                ))}
              </div>
            ) : (
              <>
                <div>
                  <h2 className="text-lg font-semibold">
                    Choose a position
                  </h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    Select the position you want to vote for.
                  </p>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-2">
                  {details.positions.map((position) => (
                    <Button
                      key={position.id}
                      variant={
                        positionId === position.id ? "default" : "outline"
                      }
                      className="shrink-0 gap-2 rounded-xl"
                      onClick={() => openPosition(position.id)}
                    >
                      {position.has_voted && (
                        <CheckCircle2 className="size-4" />
                      )}

                      {position.name}
                    </Button>
                  ))}
                </div>

                {selectedPosition ? (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-bold">
                          Candidates for {selectedPosition.name}
                        </h2>

                        <p className="mt-1 text-sm text-muted-foreground">
                          Review the candidates before making your selection.
                        </p>
                      </div>

                      {selectedPosition.has_voted ? (
                        <Badge
                          variant="outline"
                          className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                        >
                          <CheckCircle2 className="mr-1 size-3.5" />
                          Vote recorded
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          {selectedPosition.candidates.length} candidates
                        </Badge>
                      )}
                    </div>

                    {selectedPosition.has_voted && (
                      <Alert>
                        <CheckCircle2 className="size-4" />
                        <AlertTitle>
                          You have voted for this position
                        </AlertTitle>
                        <AlertDescription>
                          Your vote has been recorded. You cannot vote for this
                          position again.
                        </AlertDescription>
                      </Alert>
                    )}

                    {selectedPosition.candidates.length === 0 ? (
                      <Card className="rounded-2xl border-dashed shadow-none">
                        <CardContent className="flex flex-col items-center py-12 text-center">
                          <GraduationCap className="size-10 text-muted-foreground" />

                          <h3 className="mt-4 font-semibold">
                            No candidates available
                          </h3>

                          <p className="mt-1 text-sm text-muted-foreground">
                            No candidates are listed for this position.
                          </p>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {selectedPosition.candidates.map((candidate) => {
                          const alreadyVoted = votedCandidateIds.includes(
                            candidate.id,
                          );

                          return (
                            <CandidateCard
                              key={candidate.id}
                              candidate={candidate}
                              selected={candidateId === candidate.id}
                              alreadyVoted={alreadyVoted}
                              disabled={
                                !details.room.can_vote ||
                                selectedPosition.has_voted ||
                                alreadyVoted
                              }
                              onSelect={() => setCandidateId(candidate.id)}
                            />
                          );
                        })}
                      </div>
                    )}

                    {!selectedPosition.has_voted &&
                      selectedPosition.candidates.length > 0 && (
                        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-background/95 p-4 shadow-lg backdrop-blur">
                          <div>
                            <p className="text-sm font-semibold">
                              {candidateId
                                ? "Candidate selected"
                                : "No candidate selected"}
                            </p>

                            <p className="text-xs text-muted-foreground">
                              Review your choice before submitting.
                            </p>
                          </div>

                          <Button
                            className="gap-2"
                            disabled={
                              candidateId === null ||
                              votedCandidateIds.includes(candidateId) ||
                              !details.room.can_vote ||
                              voting
                            }
                            onClick={() => setConfirmOpen(true)}
                          >
                            Review vote
                            <ChevronRight className="size-4" />
                          </Button>
                        </div>
                      )}

                    {!details.room.can_vote && (
                      <Alert>
                        <Clock3 className="size-4" />
                        <AlertTitle>Voting is unavailable</AlertTitle>
                        <AlertDescription>
                          This room is not currently open for voting.
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                ) : (
                  <Card className="rounded-2xl border-dashed shadow-none">
                    <CardContent className="flex flex-col items-center py-12 text-center">
                      <Vote className="size-10 text-primary" />

                      <h3 className="mt-4 font-semibold">
                        Select a position to continue
                      </h3>

                      <p className="mt-1 text-sm text-muted-foreground">
                        Candidates for the selected position will appear here.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </section>
        ) : (
          <>
            <section className="relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground shadow-xl sm:p-8">
              <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full border-[35px] border-current/10" />
              <div className="pointer-events-none absolute -bottom-24 right-32 size-52 rounded-full bg-white/10 blur-2xl" />

              <div className="relative max-w-2xl">
                <Badge
                  variant="outline"
                  className="border-current/25 text-current"
                >
                  <Sparkles className="mr-1 size-3.5" />
                  Student election portal
                </Badge>

                <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
                  Every voice matters.
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 opacity-85 sm:text-base">
                  Explore your eligible elections, meet the candidates, and
                  make your choice count.
                </p>

                <Button
                  variant="secondary"
                  className="mt-5 gap-2"
                  onClick={() => goToSection("Voting Rooms")}
                >
                  Explore voting rooms
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </section>

            <div className="grid gap-4 sm:grid-cols-3">
              <Card className="rounded-2xl shadow-none">
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Vote className="size-5" />
                  </div>

                  <div>
                    <p className="text-2xl font-bold">
                      {loading ? "—" : rooms.length}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      Voting rooms
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl shadow-none">
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                    <CheckCircle2 className="size-5" />
                  </div>

                  <div>
                    <p className="text-2xl font-bold">
                      {loading
                        ? "—"
                        : rooms.filter((room) => room.can_vote).length}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      Open for voting
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl shadow-none">
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <ShieldCheck className="size-5" />
                  </div>

                  <div>
                    <p className="text-sm font-bold">Secure voting</p>
                    <p className="text-xs text-muted-foreground">
                      Your voice matters. Your vote is secure.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">
                    {section === "Dashboard"
                      ? "Your election feed"
                      : section}
                  </h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    Elections available to your student account.
                  </p>
                </div>

                <Button
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => void loadRooms()}
                  disabled={loading}
                >
                  {loading && (
                    <LoaderCircle className="mr-2 size-4 animate-spin" />
                  )}
                  Refresh
                </Button>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search elections..."
                  className="rounded-xl bg-muted pl-9"
                />
              </div>

              {section === "Results" || section === "Settings" ? (
                <Card className="rounded-2xl border-dashed shadow-none">
                  <CardContent className="flex flex-col items-center py-12 text-center">
                    <GraduationCap className="size-10 text-muted-foreground" />

                    <h3 className="mt-4 font-semibold">
                      {section} is not connected yet
                    </h3>

                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                      This feature needs its own backend integration.
                    </p>

                    <Button
                      className="mt-4"
                      onClick={() => goToSection("Voting Rooms")}
                    >
                      Go to voting rooms
                    </Button>
                  </CardContent>
                </Card>
              ) : loading ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {[1, 2, 3].map((item) => (
                    <Skeleton key={item} className="h-80 rounded-2xl" />
                  ))}
                </div>
              ) : filteredRooms.length === 0 ? (
                <Card className="rounded-2xl border-dashed shadow-none">
                  <CardContent className="flex flex-col items-center py-12 text-center">
                    <Vote className="size-10 text-muted-foreground" />

                    <h3 className="mt-4 font-semibold">
                      {rooms.length === 0
                        ? "No voting rooms available"
                        : "No matching elections"}
                    </h3>

                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                      {rooms.length === 0
                        ? "Eligible published elections will appear here when available."
                        : "Try another search term."}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredRooms.map((room) => (
                    <RoomCard
                      key={room.id}
                      room={room}
                      onOpen={(selectedRoom) => void openRoom(selectedRoom)}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm your vote</DialogTitle>

            <DialogDescription>
              Review your selection carefully. After submission, you cannot
              vote again for this position.
            </DialogDescription>
          </DialogHeader>

          {selectedPosition && (
            <div className="rounded-xl border bg-muted/40 p-4">
              <p className="text-xs text-muted-foreground">Election</p>
              <p className="mt-1 font-semibold">{details?.room.name}</p>

              <p className="mt-4 text-xs text-muted-foreground">Position</p>
              <p className="mt-1 font-semibold">{selectedPosition.name}</p>

              <p className="mt-4 text-xs text-muted-foreground">
                Selected candidate
              </p>

              <p className="mt-1 font-semibold">
                {selectedPosition.candidates.find(
                  (candidate) => candidate.id === candidateId,
                )?.student_name ?? "No candidate selected"}
              </p>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              disabled={voting}
              onClick={() => setConfirmOpen(false)}
            >
              Go back
            </Button>

            <Button
              disabled={candidateId === null || voting}
              onClick={() => void submitVote()}
            >
              {voting && (
                <LoaderCircle className="mr-2 size-4 animate-spin" />
              )}

              {voting ? "Submitting..." : "Confirm and vote"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
