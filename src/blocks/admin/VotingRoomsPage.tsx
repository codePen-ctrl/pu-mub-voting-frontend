
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    CalendarClock,
    CircleAlert,
    Clock3,
    LoaderCircle,
    Pencil,
    Plus,
    RefreshCw,
    RotateCcw,
    Send,
    Trash2,
    Vote,
    X,
} from "lucide-react";

import { ApiError } from "@/api/api-types";
import {
    votingRoomsApi,
    type VotingRoom,
} from "@/api/voting-rooms-api";
import { departmentsApi, type Department } from "@/api/departments-api";
import {
    academicYearsApi,
    type AcademicYear,
} from "@/api/academic-years-api";
import { sectionsApi, type Section } from "@/api/sections-api";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.message;
    if (error instanceof Error) return error.message;
    return "Something went wrong. Please try again.";
}

function formatDate(value: string | null | undefined): string {
    if (!value) return "Not set";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

function toDateTimeLocal(value: string | null | undefined): string {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const localDate = new Date(
        date.getTime() - date.getTimezoneOffset() * 60_000,
    );

    return localDate.toISOString().slice(0, 16);
}

function toggleId(ids: number[], id: number): number[] {
    return ids.includes(id)
        ? ids.filter((value) => value !== id)
        : [...ids, id];
}

function formatYear(year: AcademicYear, departments: Department[]): string {
    const department = departments.find(
        (item) => item.id === year.department_id,
    );

    return department
        ? `${department.code} — ${year.name}`
        : year.name;
}

/**
 * DRAFT rooms are editable.
 * UPCOMING rooms are editable only before their start time.
 * PUBLISHED and CLOSED rooms are not editable.
 */
function canEditRoom(room: VotingRoom, now: number): boolean {
    if (room.status === "DRAFT") {
        return true;
    }

    return (
        room.status === "UPCOMING" &&
        !!room.starts_at &&
        new Date(room.starts_at).getTime() > now
    );
}

function RoomStatus({ status }: { status: VotingRoom["status"] }) {
    const styles: Record<VotingRoom["status"], string> = {
        DRAFT: "border-amber-500/30 bg-amber-500/10 text-amber-600",
        UPCOMING: "border-blue-500/30 bg-blue-500/10 text-blue-600",
        PUBLISHED:
            "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
        CLOSED: "border-muted bg-muted text-muted-foreground",
    };

    const labels: Record<VotingRoom["status"], string> = {
        DRAFT: "DRAFT",
        UPCOMING: "UPCOMING",
        PUBLISHED: "OPEN",
        CLOSED: "CLOSED",
    };

    return (
        <Badge variant="outline" className={styles[status]}>
            {labels[status]}
        </Badge>
    );
}

interface RoomFormInput {
    name: string;
    description: string | null;
    starts_at: string;
    ends_at: string;
    departmentIds: number[];
    academicYearIds: number[];
    sectionIds: number[];
    positions: string[];
}

export default function VotingRoomsPage() {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);
    const [rooms, setRooms] = useState<VotingRoom[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
    const [sections, setSections] = useState<Section[]>([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [statusChangingId, setStatusChangingId] = useState<number | null>(
        null,
    );

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingRoom, setEditingRoom] = useState<VotingRoom | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<VotingRoom | null>(null);

    const [statusTarget, setStatusTarget] = useState<{
        room: VotingRoom;
        action: "publish" | "unpublish";
    } | null>(null);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [startsAt, setStartsAt] = useState("");
    const [endsAt, setEndsAt] = useState("");

    const [departmentIds, setDepartmentIds] = useState<number[]>([]);
    const [academicYearIds, setAcademicYearIds] = useState<number[]>([]);
    const [sectionIds, setSectionIds] = useState<number[]>([]);
    const [positions, setPositions] = useState([
        "King",
        "Queen",
        "Innocent",
        "Popular",
    ]);

    const [newPosition, setNewPosition] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [roomData, departmentData, yearData, sectionData] =
                await Promise.all([
                    votingRoomsApi.list(),
                    departmentsApi.list(),
                    academicYearsApi.list(),
                    sectionsApi.list(),
                ]);

            setRooms(roomData);
            setDepartments(departmentData);
            setAcademicYears(yearData);
            setSections(sectionData);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => void loadData(), 0);
        return () => clearTimeout(timer);
    }, [loadData]);

    useEffect(() => {
        if (!success) return;

        const timeout = window.setTimeout(() => setSuccess(""), 3500);
        return () => window.clearTimeout(timeout);
    }, [success]);

    const availableYears = useMemo(
        () =>
            academicYears.filter((year) =>
                departmentIds.includes(year.department_id),
            ),
        [academicYears, departmentIds],
    );

    const availableSections = useMemo(
        () =>
            sections.filter((section) =>
                academicYearIds.includes(section.academic_year_id),
            ),
        [sections, academicYearIds],
    );

    function resetForm() {
        setName("");
        setDescription("");
        setStartsAt("");
        setEndsAt("");
        setDepartmentIds([]);
        setAcademicYearIds([]);
        setSectionIds([]);
        setPositions(["King", "Queen", "Innocent", "Popular"]);
        setNewPosition("");
        setError("");
    }

    function openCreateDialog() {
        setEditingRoom(null);
        resetForm();
        setDialogOpen(true);
    }

    async function openEditDialog(room: VotingRoom) {
        // Check again when the administrator clicks Update.
        if (!canEditRoom(room, now)) {
            setError(
                room.status === "CLOSED"
                    ? "Closed voting rooms cannot be updated."
                    : room.status === "PUBLISHED"
                      ? "Open voting rooms cannot be updated."
                      : "This room's scheduled start time has arrived. It can no longer be updated.",
            );
            return;
        }

        setError("");
        setSuccess("");
        setSaving(true);

        try {
            const details = await votingRoomsApi.get(room.id);

            // Check the latest room details before opening the editor.
            if (
                details.status === "CLOSED" ||
                details.status === "PUBLISHED" ||
                (details.status === "UPCOMING" &&
                    (!details.starts_at ||
                        new Date(details.starts_at).getTime() <= now))
            ) {
                setError(
                    "This voting room can no longer be updated. Refresh the room list.",
                );
                await loadData();
                return;
            }

            setEditingRoom(details);
            setName(details.name);
            setDescription(details.description ?? "");
            setStartsAt(toDateTimeLocal(details.starts_at));
            setEndsAt(toDateTimeLocal(details.ends_at));

            setDepartmentIds(
                details.scope.departments.map((item) => item.id),
            );
            setAcademicYearIds(
                details.scope.academicYears.map((item) => item.id),
            );
            setSectionIds(
                details.scope.sections.map((item) => item.id),
            );
            setPositions(details.positions.map((item) => item.name));
            setNewPosition("");

            setDialogOpen(true);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    }

    function handleDepartmentToggle(id: number) {
        const nextDepartments = toggleId(departmentIds, id);

        const nextYearIds = academicYears
            .filter((year) => nextDepartments.includes(year.department_id))
            .map((year) => year.id);

        setDepartmentIds(nextDepartments);

        setAcademicYearIds((current) =>
            current.filter((yearId) => nextYearIds.includes(yearId)),
        );

        const nextSelectedYears = academicYearIds.filter((yearId) =>
            nextYearIds.includes(yearId),
        );

        setSectionIds((current) =>
            current.filter((sectionId) => {
                const section = sections.find(
                    (item) => item.id === sectionId,
                );

                return (
                    section !== undefined &&
                    nextSelectedYears.includes(section.academic_year_id)
                );
            }),
        );
    }

    function handleYearToggle(id: number) {
        const nextYears = toggleId(academicYearIds, id);

        setAcademicYearIds(nextYears);

        setSectionIds((current) =>
            current.filter((sectionId) => {
                const section = sections.find(
                    (item) => item.id === sectionId,
                );

                return (
                    section !== undefined &&
                    nextYears.includes(section.academic_year_id)
                );
            }),
        );
    }

    function addPosition() {
        const trimmed = newPosition.trim();

        if (!trimmed) {
            setError("Enter a position name first.");
            return;
        }

        if (trimmed.length > 100) {
            setError("A position cannot exceed 100 characters.");
            return;
        }

        if (
            positions.some(
                (position) =>
                    position.toLowerCase() === trimmed.toLowerCase(),
            )
        ) {
            setError("That position has already been added.");
            return;
        }

        setPositions((current) => [...current, trimmed]);
        setNewPosition("");
        setError("");
    }

    async function handleSaveRoom() {
        const trimmedName = name.trim();

        if (!trimmedName) {
            setError("Room name is required.");
            return;
        }

        if (trimmedName.length > 200) {
            setError("Room name cannot exceed 200 characters.");
            return;
        }

        if (!startsAt || !endsAt) {
            setError("Choose both a start date and an end date.");
            return;
        }

        const startDate = new Date(startsAt);
        const endDate = new Date(endsAt);

        if (
            Number.isNaN(startDate.getTime()) ||
            Number.isNaN(endDate.getTime())
        ) {
            setError("Enter valid start and end dates.");
            return;
        }

        if (endDate <= startDate) {
            setError("The end date and time must be after the start.");
            return;
        }

        if (departmentIds.length === 0) {
            setError("Select at least one department.");
            return;
        }

        if (positions.length === 0) {
            setError("Add at least one voting position.");
            return;
        }

        // Prevent saving an edit after the scheduled start time.
        if (editingRoom && !canEditRoom(editingRoom, now)) {
            setError(
                "This voting room can no longer be updated. Refresh the room list.",
            );
            return;
        }

        setSaving(true);
        setError("");
        setSuccess("");

        try {
            const input: RoomFormInput = {
                name: trimmedName,
                description: description.trim() || null,
                starts_at: startDate.toISOString(),
                ends_at: endDate.toISOString(),
                departmentIds,
                academicYearIds,
                sectionIds,
                positions,
            };

            const wasEditing = editingRoom !== null;

            if (editingRoom) {
                await votingRoomsApi.update(editingRoom.id, input);
            } else {
                await votingRoomsApi.create(input);
            }

            setDialogOpen(false);
            setEditingRoom(null);
            resetForm();

            await loadData();

            setSuccess(
                wasEditing
                    ? "Voting room updated successfully."
                    : "Voting room created successfully.",
            );
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    }

    async function handleStatusChange() {
        if (!statusTarget) return;

        const { room, action } = statusTarget;

        setStatusChangingId(room.id);
        setError("");
        setSuccess("");

        try {
            if (action === "publish") {
                await votingRoomsApi.publish(room.id);
            } else {
                await votingRoomsApi.unpublish(room.id);
            }

            setStatusTarget(null);

            await loadData();

            setSuccess(
                action === "publish"
                    ? "Voting room published successfully."
                    : "Voting room set back to draft successfully.",
            );
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setStatusChangingId(null);
        }
    }

    async function handleDelete() {
        if (!deleteTarget) return;

        setDeletingId(deleteTarget.id);
        setError("");
        setSuccess("");

        try {
            await votingRoomsApi.delete(deleteTarget.id);

            setRooms((current) =>
                current.filter((room) => room.id !== deleteTarget.id),
            );

            setSuccess("Voting room deleted successfully.");
            setDeleteTarget(null);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
                        <Vote className="size-6" />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Voting Rooms
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Create and manage your university elections.
                        </p>
                    </div>
                </div>

                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => void loadData()}
                        disabled={loading}
                        aria-label="Refresh voting rooms"
                    >
                        <RefreshCw
                            className={`mr-2 size-4 ${
                                loading ? "animate-spin" : ""
                            }`}
                        />
                        Refresh
                    </Button>

                    <Button
                        type="button"
                        onClick={openCreateDialog}
                        className="bg-violet-600 text-white hover:bg-violet-700"
                    >
                        <Plus className="mr-2 size-4" />
                        Create Room
                    </Button>
                </div>
            </div>

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"
                >
                    <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
                    <p className="flex-1">{error}</p>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setError("")}
                    >
                        Dismiss
                    </Button>
                </div>
            )}

            {success && (
                <div
                    role="status"
                    className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm text-emerald-600"
                >
                    {success}
                </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="border-border/60">
                    <CardContent className="flex items-center gap-4 p-5">
                        <div className="flex size-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
                            <Vote className="size-5" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">
                                Total rooms
                            </p>
                            <p className="text-2xl font-bold">
                                {loading ? "—" : rooms.length}
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-border/60">
                    <CardContent className="flex items-center gap-4 p-5">
                        <div className="flex size-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                            <Clock3 className="size-5" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">
                                Draft rooms
                            </p>
                            <p className="text-2xl font-bold">
                                {loading
                                    ? "—"
                                    : rooms.filter(
                                          (room) => room.status === "DRAFT",
                                      ).length}
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-border/60">
                    <CardContent className="flex items-center gap-4 p-5">
                        <div className="flex size-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
                            <CalendarClock className="size-5" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">
                                Upcoming rooms
                            </p>
                            <p className="text-2xl font-bold">
                                {loading
                                    ? "—"
                                    : rooms.filter(
                                          (room) => room.status === "UPCOMING",
                                      ).length}
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-border/60">
                    <CardContent className="flex items-center gap-4 p-5">
                        <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                            <Vote className="size-5" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">
                                Open rooms
                            </p>
                            <p className="text-2xl font-bold">
                                {loading
                                    ? "—"
                                    : rooms.filter(
                                          (room) => room.status === "PUBLISHED",
                                      ).length}
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card className="overflow-hidden border-border/60">
                <CardHeader className="border-b border-border/60">
                    <CardTitle className="text-lg">
                        All voting rooms
                    </CardTitle>
                    <CardDescription>
                        {loading
                            ? "Loading rooms..."
                            : `${rooms.length} room${
                                  rooms.length === 1 ? "" : "s"
                              } found`}
                    </CardDescription>
                </CardHeader>

                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted-foreground">
                            <LoaderCircle className="size-5 animate-spin" />
                            Loading voting rooms...
                        </div>
                    ) : rooms.length === 0 ? (
                        <div className="flex flex-col items-center px-6 py-16 text-center">
                            <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-violet-500/10 text-violet-500">
                                <Vote className="size-7" />
                            </div>
                            <h2 className="font-semibold">
                                No voting rooms yet
                            </h2>
                            <p className="mt-2 max-w-md text-sm text-muted-foreground">
                                Create your first room, choose who can vote,
                                and define the positions candidates can run for.
                            </p>
                            <Button
                                onClick={openCreateDialog}
                                className="mt-5 bg-violet-600 text-white hover:bg-violet-700"
                            >
                                <Plus className="mr-2 size-4" />
                                Create your first room
                            </Button>
                        </div>
                    ) : (
                        <div className="grid gap-4 p-4 lg:grid-cols-2">
                            {rooms.map((room) => (
                                <div
                                    key={room.id}
                                    className="min-w-0 space-y-4 rounded-xl border border-border/60 p-4 sm:p-5"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-500">
                                            <Vote className="size-5" />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <h3 className="wrap-break-word font-semibold">
                                                {room.name}
                                            </h3>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Room #{room.id}
                                            </p>
                                        </div>

                                        <RoomStatus status={room.status} />
                                    </div>

                                    <p className="wrap-break-word text-sm text-muted-foreground">
                                        {room.description ||
                                            "No description provided."}
                                    </p>

                                    <div className="grid gap-3 text-sm sm:grid-cols-2">
                                        <div>
                                            <p className="mb-1 text-xs text-muted-foreground">
                                                Starts
                                            </p>
                                            <p>{formatDate(room.starts_at)}</p>
                                        </div>
                                        <div>
                                            <p className="mb-1 text-xs text-muted-foreground">
                                                Ends
                                            </p>
                                            <p>{formatDate(room.ends_at)}</p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap justify-end gap-2 border-t border-border/60 pt-3">
                                        {canEditRoom(room, now) && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                disabled={
                                                    saving ||
                                                    statusChangingId !== null ||
                                                    deletingId !== null
                                                }
                                                onClick={() =>
                                                    void openEditDialog(room)
                                                }
                                            >
                                                <Pencil className="mr-2 size-4" />
                                                Update
                                            </Button>
                                        )}

                                        {room.status === "DRAFT" && (
                                            <>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    disabled={
                                                        saving ||
                                                        statusChangingId !== null ||
                                                        deletingId !== null
                                                    }
                                                    onClick={() =>
                                                        setStatusTarget({
                                                            room,
                                                            action: "publish",
                                                        })
                                                    }
                                                    className="bg-violet-600 text-white hover:bg-violet-700"
                                                >
                                                    <Send className="mr-2 size-4" />
                                                    Publish
                                                </Button>

                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={
                                                        deletingId !== null ||
                                                        statusChangingId !== null ||
                                                        saving
                                                    }
                                                    onClick={() =>
                                                        setDeleteTarget(room)
                                                    }
                                                    className="text-destructive hover:text-destructive"
                                                >
                                                    {deletingId === room.id ? (
                                                        <LoaderCircle className="mr-2 size-4 animate-spin" />
                                                    ) : (
                                                        <Trash2 className="mr-2 size-4" />
                                                    )}
                                                    Delete
                                                </Button>
                                            </>
                                        )}

                                        {room.status === "UPCOMING" && (
                                            <p className="mr-auto self-center text-xs text-blue-600">
                                                Scheduled to open at{" "}
                                                {formatDate(room.starts_at)}.
                                            </p>
                                        )}

                                        {room.status === "PUBLISHED" && (
                                            <>
                                                <p className="mr-auto self-center text-xs text-emerald-600">
                                                    Voting is currently open.
                                                </p>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={
                                                        saving ||
                                                        statusChangingId !== null ||
                                                        deletingId !== null
                                                    }
                                                    onClick={() =>
                                                        setStatusTarget({
                                                            room,
                                                            action: "unpublish",
                                                        })
                                                    }
                                                >
                                                    {statusChangingId ===
                                                    room.id ? (
                                                        <LoaderCircle className="mr-2 size-4 animate-spin" />
                                                    ) : (
                                                        <RotateCcw className="mr-2 size-4" />
                                                    )}
                                                    Set to Draft
                                                </Button>
                                            </>
                                        )}

                                        {room.status === "CLOSED" && (
                                            <>
                                                <p className="mr-auto self-center text-xs text-muted-foreground">
                                                    This room is closed.
                                                </p>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={
                                                        deletingId !== null ||
                                                        statusChangingId !== null ||
                                                        saving
                                                    }
                                                    onClick={() =>
                                                        setDeleteTarget(room)
                                                    }
                                                    className="text-destructive hover:text-destructive"
                                                >
                                                    {deletingId === room.id ? (
                                                        <LoaderCircle className="mr-2 size-4 animate-spin" />
                                                    ) : (
                                                        <Trash2 className="mr-2 size-4" />
                                                    )}
                                                    Delete
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Create / Update room dialog */}
            <Dialog
                open={dialogOpen}
                onOpenChange={(open) => {
                    if (saving) return;

                    setDialogOpen(open);

                    if (!open) {
                        setError("");
                        setEditingRoom(null);
                    }
                }}
            >
                <DialogContent className="max-h-[90dvh] w-[calc(100%-1rem)] overflow-y-auto rounded-xl sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editingRoom
                                ? "Update voting room"
                                : "Create voting room"}
                        </DialogTitle>
                        <DialogDescription>
                            Configure the election schedule, eligible voters,
                            and positions available to candidates.
                        </DialogDescription>
                    </DialogHeader>

                    {error && (
                        <div
                            role="alert"
                            className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                        >
                            <CircleAlert className="mt-0.5 size-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="space-y-7 py-2">
                        <section className="space-y-4">
                            <div>
                                <h3 className="font-semibold">Room details</h3>
                                <p className="text-sm text-muted-foreground">
                                    Name and schedule for this election.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="voting-room-name">
                                    Room name *
                                </Label>
                                <Input
                                    id="voting-room-name"
                                    value={name}
                                    onChange={(event) =>
                                        setName(event.target.value)
                                    }
                                    placeholder="e.g. First Year EC Election"
                                    maxLength={200}
                                    disabled={saving}
                                />
                                <p className="text-xs text-muted-foreground">
                                    {name.length}/200 characters
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="voting-room-description">
                                    Description
                                </Label>
                                <textarea
                                    id="voting-room-description"
                                    value={description}
                                    onChange={(event) =>
                                        setDescription(event.target.value)
                                    }
                                    placeholder="Describe the purpose of this election..."
                                    maxLength={65535}
                                    disabled={saving}
                                    rows={3}
                                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="voting-room-start">
                                        Start date and time *
                                    </Label>
                                    <Input
                                        id="voting-room-start"
                                        type="datetime-local"
                                        value={startsAt}
                                        onChange={(event) =>
                                            setStartsAt(event.target.value)
                                        }
                                        disabled={saving}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="voting-room-end">
                                        End date and time *
                                    </Label>
                                    <Input
                                        id="voting-room-end"
                                        type="datetime-local"
                                        value={endsAt}
                                        onChange={(event) =>
                                            setEndsAt(event.target.value)
                                        }
                                        min={startsAt || undefined}
                                        disabled={saving}
                                    />
                                </div>
                            </div>

                            <p className="text-xs text-muted-foreground">
                                Dates are sent to the server as ISO timestamps.
                            </p>
                        </section>

                        <section className="space-y-4">
                            <div>
                                <h3 className="font-semibold">
                                    Voting eligibility
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                    Select at least one department. Academic
                                    years and sections are optional and must
                                    belong to the selected parent scope.
                                </p>
                            </div>

                            <ScopeGroup
                                title="Departments *"
                                disabled={saving}
                            >
                                {departments.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">
                                        No departments available.
                                    </p>
                                ) : (
                                    departments.map((department) => (
                                        <label
                                            key={department.id}
                                            className="flex cursor-pointer items-start gap-3 rounded-lg border border-border/60 p-3 text-sm hover:bg-muted/50"
                                        >
                                            <input
                                                type="checkbox"
                                                className="mt-1 accent-violet-600"
                                                checked={departmentIds.includes(
                                                    department.id,
                                                )}
                                                onChange={() =>
                                                    handleDepartmentToggle(
                                                        department.id,
                                                    )
                                                }
                                                disabled={saving}
                                            />
                                            <span className="min-w-0">
                                                <span className="block font-medium">
                                                    {department.code}
                                                </span>
                                                <span className="block text-muted-foreground">
                                                    {department.name}
                                                </span>
                                            </span>
                                        </label>
                                    ))
                                )}
                            </ScopeGroup>

                            <ScopeGroup
                                title={`Academic years (${academicYearIds.length} selected)`}
                                disabled={saving}
                            >
                                {availableYears.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">
                                        {departmentIds.length === 0
                                            ? "Select a department first."
                                            : "No academic years exist under the selected departments."}
                                    </p>
                                ) : (
                                    availableYears.map((year) => (
                                        <label
                                            key={year.id}
                                            className="flex cursor-pointer items-center gap-3 rounded-lg border border-border/60 p-3 text-sm hover:bg-muted/50"
                                        >
                                            <input
                                                type="checkbox"
                                                className="accent-violet-600"
                                                checked={academicYearIds.includes(
                                                    year.id,
                                                )}
                                                onChange={() =>
                                                    handleYearToggle(year.id)
                                                }
                                                disabled={saving}
                                            />
                                            <span>
                                                {formatYear(year, departments)}
                                            </span>
                                        </label>
                                    ))
                                )}
                            </ScopeGroup>

                            <ScopeGroup
                                title={`Sections (${sectionIds.length} selected)`}
                                disabled={saving}
                            >
                                {availableSections.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">
                                        {academicYearIds.length === 0
                                            ? "Select at least one academic year to choose sections."
                                            : "No sections exist under the selected academic years. You can leave sections unselected."}
                                    </p>
                                ) : (
                                    availableSections.map((section) => (
                                        <label
                                            key={section.id}
                                            className="flex cursor-pointer items-center gap-3 rounded-lg border border-border/60 p-3 text-sm hover:bg-muted/50"
                                        >
                                            <input
                                                type="checkbox"
                                                className="accent-violet-600"
                                                checked={sectionIds.includes(
                                                    section.id,
                                                )}
                                                onChange={() =>
                                                    setSectionIds((current) =>
                                                        toggleId(
                                                            current,
                                                            section.id,
                                                        ),
                                                    )
                                                }
                                                disabled={saving}
                                            />
                                            <span>{section.name}</span>
                                        </label>
                                    ))
                                )}
                            </ScopeGroup>
                        </section>

                        <section className="space-y-4">
                            <div>
                                <h3 className="font-semibold">
                                    Voting positions *
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                    Add the positions candidates may run for in
                                    this room. Position names must be unique.
                                </p>
                            </div>

                            <div className="flex flex-col gap-2 sm:flex-row">
                                <Input
                                    value={newPosition}
                                    onChange={(event) =>
                                        setNewPosition(event.target.value)
                                    }
                                    placeholder="e.g. President"
                                    maxLength={100}
                                    disabled={saving}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter") {
                                            event.preventDefault();
                                            addPosition();
                                        }
                                    }}
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={addPosition}
                                    disabled={saving}
                                >
                                    <Plus className="mr-2 size-4" />
                                    Add position
                                </Button>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {positions.map((position) => (
                                    <Badge
                                        key={position.toLowerCase()}
                                        variant="secondary"
                                        className="gap-2 px-3 py-2 text-sm"
                                    >
                                        {position}
                                        <button
                                            type="button"
                                            aria-label={`Remove ${position}`}
                                            disabled={saving}
                                            onClick={() =>
                                                setPositions((current) =>
                                                    current.filter(
                                                        (item) =>
                                                            item !== position,
                                                    ),
                                                )
                                            }
                                            className="rounded-full text-muted-foreground hover:text-destructive disabled:opacity-50"
                                        >
                                            <X className="size-3.5" />
                                        </button>
                                    </Badge>
                                ))}
                            </div>

                            {positions.length === 0 && (
                                <p className="text-sm text-destructive">
                                    Add at least one position to save the room.
                                </p>
                            )}
                        </section>

                        <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4 text-sm">
                            <p className="font-medium">
                                Room status: {editingRoom?.status ?? "DRAFT"}
                            </p>
                            <p className="mt-1 text-muted-foreground">
                                {editingRoom
                                    ? editingRoom.status === "UPCOMING"
                                        ? "You can update this room before its scheduled start time. Once voting begins, it can no longer be edited."
                                        : "Saving changes will preserve the room's status according to the backend's scheduling rules."
                                    : "The room will be created as a draft. Publish it separately when the configuration is ready."}
                            </p>
                        </div>
                    </div>

                    <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                setDialogOpen(false);
                                setEditingRoom(null);
                                setError("");
                            }}
                            disabled={saving}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={() => void handleSaveRoom()}
                            disabled={saving}
                            className="bg-violet-600 text-white hover:bg-violet-700"
                        >
                            {saving && (
                                <LoaderCircle className="mr-2 size-4 animate-spin" />
                            )}
                            {editingRoom
                                ? "Save changes"
                                : "Create voting room"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Publish / Set to Draft confirmation */}
            <Dialog
                open={statusTarget !== null}
                onOpenChange={(open) => {
                    if (statusChangingId !== null) return;
                    if (!open) setStatusTarget(null);
                }}
            >
                <DialogContent className="w-[calc(100%-2rem)] rounded-xl sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {statusTarget?.action === "publish"
                                ? "Publish voting room?"
                                : "Set room back to draft?"}
                        </DialogTitle>
                        <DialogDescription>
                            {statusTarget?.action === "publish" ? (
                                <>
                                    Publish{" "}
                                    <span className="font-semibold text-foreground">
                                        {statusTarget.room.name}
                                    </span>
                                    ? The backend will validate the room before
                                    changing its status.
                                </>
                            ) : (
                                <>
                                    Set{" "}
                                    <span className="font-semibold text-foreground">
                                        {statusTarget?.room.name}
                                    </span>{" "}
                                    back to DRAFT? This action should only be
                                    available when permitted by the backend.
                                </>
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setStatusTarget(null)}
                            disabled={statusChangingId !== null}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={() => void handleStatusChange()}
                            disabled={statusChangingId !== null}
                            className={
                                statusTarget?.action === "publish"
                                    ? "bg-violet-600 text-white hover:bg-violet-700"
                                    : ""
                            }
                        >
                            {statusChangingId !== null && (
                                <LoaderCircle className="mr-2 size-4 animate-spin" />
                            )}
                            {statusTarget?.action === "publish"
                                ? "Publish room"
                                : "Set to Draft"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete confirmation */}
            <Dialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (deletingId !== null) return;
                    if (!open) setDeleteTarget(null);
                }}
            >
                <DialogContent className="w-[calc(100%-2rem)] rounded-xl sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete voting room?</DialogTitle>
                        <DialogDescription>
                            Delete{" "}
                            <span className="font-semibold text-foreground">
                                {deleteTarget?.name}
                            </span>
                            ? This cannot be undone.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleteTarget(null)}
                            disabled={deletingId !== null}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => void handleDelete()}
                            disabled={deletingId !== null}
                        >
                            {deletingId !== null && (
                                <LoaderCircle className="mr-2 size-4 animate-spin" />
                            )}
                            Delete room
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function ScopeGroup({
    title,
    disabled,
    children,
}: {
    title: string;
    disabled: boolean;
    children: React.ReactNode;
}) {
    return (
        <fieldset className="space-y-2" disabled={disabled}>
            <legend className="mb-2 text-sm font-medium">{title}</legend>
            <div className="grid gap-2 sm:grid-cols-2">{children}</div>
        </fieldset>
    );
}