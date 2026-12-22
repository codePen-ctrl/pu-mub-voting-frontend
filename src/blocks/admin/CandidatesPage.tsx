
import { useCallback, useEffect, useState } from "react";
import {
    Camera,
    Eye,
    ImagePlus,
    Pencil,
    Plus,
    RefreshCw,
    Trash2,
    Users,
    X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

import { studentsApi, type Student } from "@/api/students-api";
import {
    votingRoomsApi,
    type VotingRoom,
    type VotingRoomDetails,
} from "@/api/voting-rooms-api";
import {
    candidatesApi,
    type Candidate,
    type CandidatePhoto,
} from "@/api/candidates-api";
import type { ApiResponse } from "@/api/api-types";

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const MAX_PHOTOS = 10;

const ALLOWED_PHOTO_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

function unwrap<T>(response: ApiResponse<T>): T {
    if (!response.success) {
        throw new Error(response.message || "The request failed.");
    }

    return response.data;
}

function errorMessage(error: unknown): string {
    return error instanceof Error
        ? error.message
        : "An unexpected error occurred.";
}

function candidatePhotos(candidate: Candidate): CandidatePhoto[] {
    return candidate.photos ?? [];
}

function primaryPhoto(candidate: Candidate): string | null {
    return (
        candidate.photo_url ??
        candidatePhotos(candidate)[0]?.photo_url ??
        null
    );
}

function formatDate(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleString();
}

export default function CandidatesPage() {
    const [rooms, setRooms] = useState<VotingRoom[]>([]);
    const [students, setStudents] = useState<Student[]>([]);
    const [roomId, setRoomId] = useState("");
    const [roomDetails, setRoomDetails] =
        useState<VotingRoomDetails | null>(null);
    const [candidates, setCandidates] = useState<Candidate[]>([]);

    const [studentUserId, setStudentUserId] = useState("");
    const [positionIds, setPositionIds] = useState<number[]>([]);
    const [editingId, setEditingId] = useState<number | null>(null);

    const [photoFiles, setPhotoFiles] = useState<File[]>([]);
    const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);

    const [loading, setLoading] = useState(true);
    const [loadingCandidates, setLoadingCandidates] = useState(false);
    const [saving, setSaving] = useState(false);
    const [photoDeleting, setPhotoDeleting] = useState(false);
    const [deletingPhotoId, setDeletingPhotoId] =
        useState<number | null>(null);

    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [studentSearch, setStudentSearch] = useState("");

    const editingCandidate =
        candidates.find((candidate) => candidate.id === editingId) ?? null;

    const canManageCandidates = roomDetails?.status === "DRAFT" || roomDetails?.status === "UPCOMING";

    useEffect(() => {
        const urls = photoFiles.map((file) =>
            URL.createObjectURL(file),
        );

        const timer = setTimeout(() => setPhotoPreviews(urls), 0);

        return () => {
            clearTimeout(timer);
            urls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, [photoFiles]);

    const loadInitialData = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [roomResponse, studentResponse] = await Promise.all([
                votingRoomsApi.list(),
                studentsApi.list({ page: 1, limit: 100 }),
            ]);

            const nextRooms = roomResponse;
            const nextStudents = unwrap(studentResponse);

            setRooms(nextRooms);
            setStudents(nextStudents.students);

            setRoomId((current) => {
                if (
                    current &&
                    nextRooms.some((room) => String(room.id) === current)
                ) {
                    return current;
                }

                const draft = nextRooms.find(
                    (room) => room.status === "DRAFT",
                );

                return String((draft ?? nextRooms[0])?.id ?? "");
            });
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => void loadInitialData(), 0);
        return () => clearTimeout(timer);
    }, [loadInitialData]);

    const loadRoomCandidates = useCallback(async (id: number) => {
        setLoadingCandidates(true);
        setError("");

        try {
            const [roomResponse, candidateResponse] = await Promise.all([
                votingRoomsApi.get(id),
                candidatesApi.list({ roomId: id }),
            ]);

            setRoomDetails(roomResponse);
            setCandidates(unwrap(candidateResponse));
        } catch (err) {
            setRoomDetails(null);
            setCandidates([]);
            setError(errorMessage(err));
        } finally {
            setLoadingCandidates(false);
        }
    }, []);

    useEffect(() => {
        if (!roomId) {
            const timer = setTimeout(() => {
                setRoomDetails(null);
                setCandidates([]);
                setLoadingCandidates(false);
            }, 0);
            return () => clearTimeout(timer);
        }

        let active = true;

        async function load() {
            setLoadingCandidates(true);
            setError("");

            try {
                const [roomResponse, candidateResponse] = await Promise.all([
                    votingRoomsApi.get(Number(roomId)),
                    candidatesApi.list({ roomId: Number(roomId) }),
                ]);

                if (!active) return;

                setRoomDetails(roomResponse);
                setCandidates(unwrap(candidateResponse));
            } catch (err) {
                if (!active) return;

                setRoomDetails(null);
                setCandidates([]);
                setError(errorMessage(err));
            } finally {
                if (active) {
                    setLoadingCandidates(false);
                }
            }
        }

        const timer = setTimeout(() => void load(), 0);

        return () => {
            clearTimeout(timer);
            active = false;
        };
    }, [roomId]);

    function resetForm() {
        setEditingId(null);
        setStudentUserId("");
        setPositionIds([]);
        setStudentSearch("");
        setPhotoFiles([]);
        setNotice("");
    }

    function togglePosition(id: number, checked: boolean) {
        setPositionIds((current) =>
            checked
                ? [...current, id]
                : current.filter((positionId) => positionId !== id),
        );
    }

    function startEditing(candidate: Candidate) {
        setEditingId(candidate.id);
        setStudentUserId(String(candidate.student_user_id));
        setPositionIds(candidate.positions.map((position) => position.id));
        setPhotoFiles([]);
        setNotice("");
        setError("");

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function handlePhotoChange(
        event: React.ChangeEvent<HTMLInputElement>,
    ) {
        const files = Array.from(event.target.files ?? []);

        // Allow choosing the same files again later.
        event.target.value = "";

        if (files.length === 0) return;

        setError("");
        setNotice("");

        if (photoFiles.length + files.length > MAX_PHOTOS) {
            setError(`You can select up to ${MAX_PHOTOS} photos at a time.`);
            return;
        }

        const invalidType = files.find(
            (file) => !ALLOWED_PHOTO_TYPES.includes(file.type),
        );

        if (invalidType) {
            setError(
                `${invalidType.name}: choose a JPEG, PNG, or WebP image.`,
            );
            return;
        }

        const oversizedFile = files.find(
            (file) => file.size > MAX_PHOTO_SIZE,
        );

        if (oversizedFile) {
            setError(`${oversizedFile.name} exceeds the 5 MB size limit.`);
            return;
        }

        setPhotoFiles((current) => [...current, ...files]);
    }

    function removeSelectedPhoto(index: number) {
        setPhotoFiles((current) =>
            current.filter((_, currentIndex) => currentIndex !== index),
        );
    }

    async function handleSearchStudents() {
        setError("");

        try {
            const response = await studentsApi.list({
                page: 1,
                limit: 100,
                search: studentSearch,
            });

            setStudents(unwrap(response).students);
        } catch (err) {
            setError(errorMessage(err));
        }
    }

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();
        setError("");
        setNotice("");

        if (!roomId || !roomDetails) {
            setError("Select a voting room first.");
            return;
        }

        if (!canManageCandidates) {
            setError(
                "Candidates can only be changed in draft or upcoming voting rooms.",
            );
            return;
        }

        if (!studentUserId) {
            setError("Select a student.");
            return;
        }

        if (positionIds.length === 0) {
            setError("Select at least one position.");
            return;
        }

        const selectedPhotos = [...photoFiles];
        setSaving(true);

        try {
            let candidateId: number;
            let action: "added" | "updated";

            if (editingId !== null) {
                const response = await candidatesApi.update(editingId, {
                    studentUserId: Number(studentUserId),
                    positionIds,
                });

                unwrap(response);

                candidateId = editingId;
                action = "updated";
            } else {
                const created = unwrap(
                    await candidatesApi.create({
                        roomId: Number(roomId),
                        studentUserId: Number(studentUserId),
                        positionIds,
                    }),
                );

                candidateId = created.id;
                action = "added";
            }

            if (selectedPhotos.length > 0) {
                try {
                    await candidatesApi.uploadPhotos(
                        candidateId,
                        selectedPhotos,
                    );
                } catch (photoError) {
                    resetForm();
                    await loadRoomCandidates(Number(roomId));

                    setError(
                        `Candidate was ${action}, but photo upload failed: ${errorMessage(photoError)}`,
                    );
                    return;
                }
            }

            resetForm();
            await loadRoomCandidates(Number(roomId));

            setNotice(
                selectedPhotos.length > 0
                    ? `Candidate ${action} and ${selectedPhotos.length} photo(s) uploaded successfully.`
                    : `Candidate ${action} successfully.`,
            );
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setSaving(false);
        }
    }

    async function handleDeletePhoto(
        candidate: Candidate,
        photo: CandidatePhoto,
    ) {
        const confirmed = window.confirm(
            `Remove this photo of ${candidate.student_name}?`,
        );

        if (!confirmed) return;

        setPhotoDeleting(true);
        setDeletingPhotoId(photo.id);
        setError("");
        setNotice("");

        try {
            unwrap(
                await candidatesApi.deletePhoto(candidate.id, photo.id),
            );

            await loadRoomCandidates(Number(roomId));

            setNotice("Candidate photo removed successfully.");
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setPhotoDeleting(false);
            setDeletingPhotoId(null);
        }
    }

    async function handleDelete(candidate: Candidate) {
        const confirmed = window.confirm(
            `Remove ${candidate.student_name} from "${candidate.room_name}"?`,
        );

        if (!confirmed) return;

        setError("");
        setNotice("");

        try {
            unwrap(await candidatesApi.delete(candidate.id));

            setCandidates((current) =>
                current.filter((item) => item.id !== candidate.id),
            );

            if (editingId === candidate.id) {
                resetForm();
            }

            setNotice("Candidate removed successfully.");
        } catch (err) {
            setError(errorMessage(err));
        }
    }

    if (loading) {
        return (
            <div className="flex min-h-64 items-center justify-center text-sm text-muted-foreground">
                Loading Candidates...
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-sm font-medium text-primary">
                        ELECTION MANAGEMENT
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight">
                        Candidates
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Manage candidate photos, students, and positions in voting rooms.
                    </p>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    onClick={() => void loadInitialData()}
                    disabled={loadingCandidates || saving}
                >
                    <RefreshCw className="mr-2 size-4" />
                    Refresh
                </Button>
            </div>

            {error && (
                <div
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                >
                    {error}
                </div>
            )}

            {notice && (
                <div
                    role="status"
                    className="rounded-lg border p-3 text-sm"
                >
                    {notice}
                </div>
            )}

            <section className="rounded-xl border bg-card p-4 shadow-sm sm:p-6">
                <div className="mb-5 flex items-center gap-2">
                    <Users className="size-5 text-primary" />
                    <h2 className="font-semibold">
                        {editingId !== null ? "Edit Candidate" : "Add Candidate"}
                    </h2>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                            <label
                                htmlFor="candidate-room"
                                className="text-sm font-medium"
                            >
                                Voting room
                            </label>

                            <select
                                id="candidate-room"
                                value={roomId}
                                onChange={(event) => {
                                    setRoomId(event.target.value);
                                    resetForm();
                                }}
                                disabled={saving}
                                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                            >
                                <option value="">Select a voting room</option>

                                {rooms.map((room) => (
                                    <option key={room.id} value={room.id}>
                                        {room.name} ({room.status})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label
                                htmlFor="candidate-student-search"
                                className="text-sm font-medium"
                            >
                                Find student
                            </label>

                            <div className="flex gap-2">
                                <input
                                    id="candidate-student-search"
                                    value={studentSearch}
                                    onChange={(event) =>
                                        setStudentSearch(event.target.value)
                                    }
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter") {
                                            event.preventDefault();
                                            void handleSearchStudents();
                                        }
                                    }}
                                    placeholder="Name, email, or MUB-ID"
                                    className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm"
                                />

                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => void handleSearchStudents()}
                                    disabled={saving}
                                >
                                    Search
                                </Button>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label
                            htmlFor="candidate-student"
                            className="text-sm font-medium"
                        >
                            Student
                        </label>

                        <select
                            id="candidate-student"
                            value={studentUserId}
                            onChange={(event) =>
                                setStudentUserId(event.target.value)
                            }
                            disabled={!roomId || !canManageCandidates || saving}
                            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                        >
                            <option value="">Select an existing student</option>

                            {students.map((student) => (
                                <option key={student.id} value={student.id}>
                                    {student.name} — {student.mub_id} (
                                    {student.email})
                                </option>
                            ))}
                        </select>

                        <p className="text-xs text-muted-foreground">
                            Only existing student accounts are used. No new
                            student account is created here.
                        </p>
                    </div>

                    <div className="space-y-3">
                        <div>
                            <p className="text-sm font-medium">
                                Candidate photos
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                JPEG, PNG, or WebP. Maximum 5 MB per photo.
                                Select up to {MAX_PHOTOS} photos per upload.
                            </p>
                        </div>

                        {editingCandidate &&
                            candidatePhotos(editingCandidate).length > 0 && (
                                <div className="space-y-2">
                                    <p className="text-xs font-medium text-muted-foreground">
                                        Saved photos (
                                        {candidatePhotos(editingCandidate).length})
                                    </p>

                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                                        {candidatePhotos(editingCandidate).map(
                                            (photo) => (
                                                <div
                                                    key={photo.id}
                                                    className="group relative overflow-hidden rounded-lg border"
                                                >
                                                    {photo.photo_url ? (
                                                        <img
                                                            src={photo.photo_url}
                                                            alt={`${editingCandidate.student_name}'s photo`}
                                                            className="aspect-square w-full object-cover"
                                                            loading="lazy"
                                                        />
                                                    ) : (
                                                        <div className="flex aspect-square items-center justify-center bg-muted">
                                                            <Camera className="size-7 text-muted-foreground" />
                                                        </div>
                                                    )}

                                                    <div className="p-2">
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            Photo #{photo.id}
                                                        </p>
                                                    </div>

                                                    <Button
                                                        type="button"
                                                        size="icon"
                                                        variant="destructive"
                                                        className="absolute right-2 top-2 size-8"
                                                        aria-label="Delete photo"
                                                        title="Delete photo"
                                                        onClick={() =>
                                                            void handleDeletePhoto(
                                                                editingCandidate,
                                                                photo,
                                                            )
                                                        }
                                                        disabled={
                                                            !canManageCandidates ||
                                                            saving ||
                                                            photoDeleting
                                                        }
                                                    >
                                                        {deletingPhotoId === photo.id ? (
                                                            <RefreshCw className="size-4 animate-spin" />
                                                        ) : (
                                                            <Trash2 className="size-4" />
                                                        )}
                                                    </Button>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                </div>
                            )}

                        <div className="space-y-3">
                            <label
                                htmlFor="candidate-photos"
                                className={`inline-flex h-10 cursor-pointer items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground ${
                                    !canManageCandidates ||
                                    saving ||
                                    photoDeleting ||
                                    photoFiles.length >= MAX_PHOTOS
                                        ? "pointer-events-none opacity-50"
                                        : ""
                                }`}
                            >
                                <ImagePlus className="mr-2 size-4" />
                                Select Photos
                            </label>

                            <input
                                id="candidate-photos"
                                type="file"
                                multiple
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handlePhotoChange}
                                disabled={
                                    !canManageCandidates ||
                                    saving ||
                                    photoDeleting ||
                                    photoFiles.length >= MAX_PHOTOS
                                }
                                className="sr-only"
                            />

                            {photoFiles.length > 0 && (
                                <>
                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                                        {photoFiles.map((file, index) => (
                                            <div
                                                key={`${file.name}-${file.size}-${index}`}
                                                className="overflow-hidden rounded-lg border"
                                            >
                                                <div className="relative">
                                                    <img
                                                        src={photoPreviews[index]}
                                                        alt={`Selected photo ${index + 1}`}
                                                        className="aspect-square w-full object-cover"
                                                    />

                                                    <Button
                                                        type="button"
                                                        size="icon"
                                                        variant="destructive"
                                                        className="absolute right-2 top-2 size-8"
                                                        aria-label="Remove selected photo"
                                                        onClick={() =>
                                                            removeSelectedPhoto(index)
                                                        }
                                                        disabled={saving}
                                                    >
                                                        <X className="size-4" />
                                                    </Button>
                                                </div>

                                                <p
                                                    className="truncate p-2 text-xs text-muted-foreground"
                                                    title={file.name}
                                                >
                                                    {file.name}
                                                </p>
                                            </div>
                                        ))}
                                    </div>

                                    <p className="text-xs text-muted-foreground">
                                        {photoFiles.length} photo(s) selected.
                                        They will upload when you save the candidate.
                                    </p>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setPhotoFiles([])}
                                        disabled={saving}
                                    >
                                        <X className="mr-2 size-4" />
                                        Clear Selected Photos
                                    </Button>
                                </>
                            )}

                            {photoFiles.length === 0 && (
                                <p className="text-xs text-muted-foreground">
                                    {editingCandidate
                                        ? "Existing photos will be kept. Select additional photos to add more."
                                        : "Select one or more photos to upload when you save the candidate."}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div>
                            <p className="text-sm font-medium">Positions</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Select every position this candidate may run for.
                            </p>
                        </div>

                        {!roomId ? (
                            <p className="text-sm text-muted-foreground">
                                Select a voting room to see its positions.
                            </p>
                        ) : roomDetails?.positions.length ? (
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                {roomDetails.positions.map((position) => (
                                    <label
                                        key={position.id}
                                        className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={positionIds.includes(position.id)}
                                            onChange={(event) =>
                                                togglePosition(
                                                    position.id,
                                                    event.target.checked,
                                                )
                                            }
                                            disabled={!canManageCandidates || saving}
                                            className="size-4 accent-primary"
                                        />

                                        <span className="text-sm font-medium">
                                            {position.name}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        ) : (
                            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                                This room has no configured positions.
                            </p>
                        )}
                    </div>

                    {roomDetails &&
                    !canManageCandidates && (
                        <p className="text-sm text-muted-foreground">
                            This room is {roomDetails.status.toLowerCase()}.
                            Candidate changes are disabled while the room is
                            open or closed.
                        </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="submit"
                            disabled={
                                saving ||
                                photoDeleting ||
                                !roomId ||
                                !canManageCandidates ||
                                !roomDetails?.positions.length
                            }
                        >
                            <Plus className="mr-2 size-4" />
                            {saving
                                ? "Saving..."
                                : editingId !== null
                                    ? "Save Changes"
                                    : "Add Candidate"}
                        </Button>

                        {editingId !== null && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={resetForm}
                                disabled={saving || photoDeleting}
                            >
                                Cancel
                            </Button>
                        )}
                    </div>
                </form>
            </section>

            <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
                <div className="flex flex-col gap-2 border-b p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div>
                        <h2 className="font-semibold">Registered Candidates</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {roomDetails?.name ?? "Select a voting room"}
                        </p>
                    </div>

                    <div className="text-sm text-muted-foreground">
                        {candidates.length} candidate
                        {candidates.length === 1 ? "" : "s"}
                    </div>
                </div>

                {loadingCandidates ? (
                    <div className="p-8 text-center text-sm text-muted-foreground">
                        Loading candidates...
                    </div>
                ) : !roomId ? (
                    <div className="p-8 text-center text-sm text-muted-foreground">
                        Select a voting room to view its candidates.
                    </div>
                ) : candidates.length === 0 ? (
                    <div className="p-8 text-center">
                        <Users className="mx-auto size-8 text-muted-foreground" />
                        <p className="mt-3 font-medium">No candidates yet</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Add an eligible student using the form above.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3 font-medium">Student</th>
                                    <th className="px-4 py-3 font-medium">MUB-ID</th>
                                    <th className="px-4 py-3 font-medium">Positions</th>
                                    <th className="px-4 py-3 font-medium">Photos</th>
                                    <th className="px-4 py-3 text-right font-medium">
                                        Actions
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y">
                                {candidates.map((candidate) => {
                                    const photos = candidatePhotos(candidate);
                                    const avatar = primaryPhoto(candidate);

                                    return (
                                        <tr key={candidate.id}>
                                            <td className="px-4 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted/40">
                                                        {avatar ? (
                                                            <img
                                                                src={avatar}
                                                                alt={`${candidate.student_name}'s photo`}
                                                                className="size-full object-cover"
                                                                loading="lazy"
                                                            />
                                                        ) : (
                                                            <Users className="size-5 text-muted-foreground" />
                                                        )}
                                                    </div>

                                                    <div className="min-w-0">
                                                        <p className="font-medium">
                                                            {candidate.student_name}
                                                        </p>
                                                        <p className="mt-1 text-xs text-muted-foreground">
                                                            {candidate.email}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-4 py-4">
                                                {candidate.mub_id}
                                            </td>

                                            <td className="px-4 py-4">
                                                <div className="flex flex-wrap gap-1.5">
                                                    {candidate.positions.map((position) => (
                                                        <span
                                                            key={position.id}
                                                            className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                                                        >
                                                            {position.name}
                                                        </span>
                                                    ))}
                                                </div>
                                            </td>

                                            <td className="px-4 py-4">
                                                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                                                    {photos.length}
                                                </span>
                                            </td>

                                            <td className="px-4 py-4">
                                                <div className="flex justify-end gap-2">
                                                    <Popover>
                                                        <PopoverTrigger >
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                            >
                                                                <Eye className="mr-1.5 size-3.5" />
                                                                Details
                                                            </Button>
                                                        </PopoverTrigger>

                                                        <PopoverContent
                                                            align="end"
                                                            side="left"
                                                            className="w-[min(24rem,calc(100vw-2rem))] max-h-[75vh] overflow-y-auto p-0"
                                                        >
                                                            <div className="space-y-4 p-4">
                                                                <div className="flex items-start gap-3">
                                                                    <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted">
                                                                        {avatar ? (
                                                                            <img
                                                                                src={avatar}
                                                                                alt={candidate.student_name}
                                                                                className="size-full object-cover"
                                                                            />
                                                                        ) : (
                                                                            <Users className="size-6 text-muted-foreground" />
                                                                        )}
                                                                    </div>

                                                                    <div className="min-w-0 flex-1">
                                                                        <h3 className="font-semibold">
                                                                            {candidate.student_name}
                                                                        </h3>
                                                                        <p className="break-all text-xs text-muted-foreground">
                                                                            {candidate.email}
                                                                        </p>
                                                                        <p className="mt-1 text-xs text-muted-foreground">
                                                                            MUB-ID: {candidate.mub_id}
                                                                        </p>
                                                                    </div>
                                                                </div>

                                                                <div className="grid grid-cols-2 gap-3">
                                                                    <div className="rounded-lg bg-muted/50 p-3">
                                                                        <p className="text-xs text-muted-foreground">
                                                                            Candidate ID
                                                                        </p>
                                                                        <p className="mt-1 font-semibold">
                                                                            #{candidate.id}
                                                                        </p>
                                                                    </div>

                                                                    <div className="rounded-lg bg-muted/50 p-3">
                                                                        <p className="text-xs text-muted-foreground">
                                                                            Voting room
                                                                        </p>
                                                                        <p className="mt-1 wrap-break-word text-sm font-semibold">
                                                                            {candidate.room_name}
                                                                        </p>
                                                                    </div>
                                                                </div>

                                                                <div>
                                                                    <p className="mb-2 text-sm font-medium">
                                                                        Positions
                                                                    </p>

                                                                    {candidate.positions.length > 0 ? (
                                                                        <div className="flex flex-wrap gap-1.5">
                                                                            {candidate.positions.map((position) => (
                                                                                <span
                                                                                    key={position.id}
                                                                                    className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                                                                                >
                                                                                    {position.name}
                                                                                </span>
                                                                            ))}
                                                                        </div>
                                                                    ) : (
                                                                        <p className="text-sm text-muted-foreground">
                                                                            No positions assigned.
                                                                        </p>
                                                                    )}
                                                                </div>

                                                                <div>
                                                                    <div className="mb-2 flex items-center justify-between">
                                                                        <p className="text-sm font-medium">
                                                                            Candidate photos
                                                                        </p>
                                                                        <span className="text-xs text-muted-foreground">
                                                                            {photos.length} photo(s)
                                                                        </span>
                                                                    </div>

                                                                    {photos.length > 0 ? (
                                                                        <div className="grid grid-cols-2 gap-2">
                                                                            {photos.map((photo) => (
                                                                                <div
                                                                                    key={photo.id}
                                                                                    className="overflow-hidden rounded-lg border"
                                                                                >
                                                                                    {photo.photo_url ? (
                                                                                        <a
                                                                                            href={photo.photo_url}
                                                                                            target="_blank"
                                                                                            rel="noreferrer"
                                                                                            title="Open full-size photo"
                                                                                        >
                                                                                            <img
                                                                                                src={photo.photo_url}
                                                                                                alt={`${candidate.student_name} photo ${photo.id}`}
                                                                                                className="aspect-square w-full object-cover transition-opacity hover:opacity-80"
                                                                                                loading="lazy"
                                                                                            />
                                                                                        </a>
                                                                                    ) : (
                                                                                        <div className="flex aspect-square items-center justify-center bg-muted">
                                                                                            <Camera className="size-6 text-muted-foreground" />
                                                                                        </div>
                                                                                    )}

                                                                                    <p className="truncate px-2 py-1.5 text-xs text-muted-foreground">
                                                                                        Photo #{photo.id}
                                                                                    </p>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    ) : (
                                                                        <div className="rounded-lg border border-dashed p-5 text-center">
                                                                            <Camera className="mx-auto size-6 text-muted-foreground" />
                                                                            <p className="mt-2 text-sm text-muted-foreground">
                                                                                No photos uploaded.
                                                                            </p>
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                <div className="space-y-1 border-t pt-3 text-xs text-muted-foreground">
                                                                    <p>
                                                                        Created: {formatDate(candidate.created_at)}
                                                                    </p>
                                                                    <p>
                                                                        Last updated: {formatDate(candidate.updated_at)}
                                                                    </p>
                                                                    <p>
                                                                        Room status: {candidate.room_status}
                                                                    </p>
                                                                </div>

                                                                <div className="flex justify-end">
                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        variant="outline"
                                                                        disabled={!canManageCandidates || saving}
                                                                        onClick={() =>
                                                                            startEditing(candidate)
                                                                        }
                                                                    >
                                                                        <Pencil className="mr-1.5 size-3.5" />
                                                                        Edit Candidate
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                        </PopoverContent>
                                                    </Popover>

                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        disabled={!canManageCandidates || saving}
                                                        onClick={() =>
                                                            startEditing(candidate)
                                                        }
                                                    >
                                                        <Pencil className="mr-1.5 size-3.5" />
                                                        Edit
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="destructive"
                                                        disabled={!canManageCandidates || saving}
                                                        onClick={() =>
                                                            void handleDelete(candidate)
                                                        }
                                                    >
                                                        <Trash2 className="mr-1.5 size-3.5" />
                                                        Remove
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}
