
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BookOpen,
    CheckCircle2,
    CircleAlert,
    GraduationCap,
    LoaderCircle,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Trash2,
} from "lucide-react";

import { ApiError } from "@/api/api-types";
import { academicYearsApi, type AcademicYear } from "@/api/academic-years-api";
import { sectionsApi, type Section } from "@/api/sections-api";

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
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

const ALL_YEARS = "all";

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) {
        return error.message;
    }

    if (error instanceof Error) {
        return error.message;
    }

    return "Something went wrong. Please try again.";
}

function getAcademicYearLabel(year: AcademicYear): string {
    return year.department
        ? `${year.department.code} — ${year.name}`
        : year.name;
}

export default function SectionsPage() {
    const [sections, setSections] = useState<Section[]>([]);
    const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [search, setSearch] = useState("");
    const [yearFilter, setYearFilter] = useState(ALL_YEARS);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingSection, setEditingSection] = useState<Section | null>(null);
    const [sectionName, setSectionName] = useState("");
    const [academicYearId, setAcademicYearId] = useState("");

    const [deleteTarget, setDeleteTarget] = useState<Section | null>(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [sectionData, yearData] = await Promise.all([
                sectionsApi.list(
                    "",
                    yearFilter === ALL_YEARS ? null : Number(yearFilter),
                ),
                academicYearsApi.list(),
            ]);

            setSections(sectionData);
            setAcademicYears(yearData);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [yearFilter]);

    useEffect(() => {
        const timer = setTimeout(() => void loadData(), 0);
        return () => clearTimeout(timer);
    }, [loadData]);

    useEffect(() => {
        if (!success) return;

        const timeout = window.setTimeout(() => setSuccess(""), 3500);
        return () => window.clearTimeout(timeout);
    }, [success]);

    const academicYearById = useMemo(
        () => new Map(academicYears.map((year) => [year.id, year])),
        [academicYears],
    );

    const visibleSections = useMemo(() => {
        const query = search.trim().toLowerCase();

        return sections.filter((section) => {
            const year = academicYearById.get(section.academic_year_id);

            const matchesSearch =
                !query ||
                section.name.toLowerCase().includes(query) ||
                (year ? getAcademicYearLabel(year).toLowerCase().includes(query) : false);

            const matchesYear =
                yearFilter === ALL_YEARS ||
                section.academic_year_id === Number(yearFilter);

            return matchesSearch && matchesYear;
        });
    }, [sections, search, yearFilter, academicYearById]);

    function openCreateDialog() {
        setEditingSection(null);
        setSectionName("");
        setAcademicYearId(yearFilter === ALL_YEARS ? "" : yearFilter);
        setError("");
        setDialogOpen(true);
    }

    function openEditDialog(section: Section) {
        setEditingSection(section);
        setSectionName(section.name);
        setAcademicYearId(String(section.academic_year_id));
        setError("");
        setDialogOpen(true);
    }

    async function handleSave() {
        const trimmedName = sectionName.trim();

        if (!academicYearId) {
            setError("Please select an academic year.");
            return;
        }

        if (!trimmedName) {
            setError("Section name is required.");
            return;
        }

        if (trimmedName.length > 100) {
            setError("Section name cannot exceed 100 characters.");
            return;
        }

        setSaving(true);
        setError("");
        setSuccess("");

        try {
            const input = {
                academic_year_id: Number(academicYearId),
                name: trimmedName,
            };

            if (editingSection) {
                await sectionsApi.update(editingSection.id, input);
                setSuccess("Section updated successfully.");
            } else {
                await sectionsApi.create(input);
                setSuccess("Section created successfully.");
            }

            setDialogOpen(false);
            await loadData();
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (!deleteTarget) return;

        setDeleting(true);
        setError("");
        setSuccess("");

        try {
            await sectionsApi.delete(deleteTarget.id);
            setDeleteTarget(null);
            setSuccess("Section deleted successfully.");
            await loadData();
        } catch (err) {
            setError(getErrorMessage(err));
            setDeleteTarget(null);
        } finally {
            setDeleting(false);
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
                            <BookOpen className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">
                                Sections
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Manage sections within academic years.
                            </p>
                        </div>
                    </div>
                </div>

                <Button
                    onClick={openCreateDialog}
                    disabled={loading || academicYears.length === 0}
                    className="w-full bg-violet-600 text-white hover:bg-violet-700 sm:w-auto"
                >
                    <Plus className="mr-2 size-4" />
                    Add Section
                </Button>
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
                        aria-label="Dismiss error"
                    >
                        Dismiss
                    </Button>
                </div>
            )}

            {success && (
                <div
                    role="status"
                    className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm"
                >
                    <CheckCircle2 className="size-5 shrink-0 text-emerald-500" />
                    {success}
                </div>
            )}

            <Card className="overflow-hidden border-border/60">
                <CardHeader className="gap-4 border-b border-border/60">
                    <div className="flex flex-col gap-1">
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <GraduationCap className="size-5 text-violet-500" />
                            All Sections
                        </CardTitle>
                        <CardDescription>
                            {loading
                                ? "Loading sections..."
                                : `${visibleSections.length} section${visibleSections.length === 1 ? "" : "s"} found`}
                        </CardDescription>
                    </div>

                    <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.5rem] lg:grid-cols-[minmax(0,1fr)_minmax(220px,0.8fr)_2.5rem]">
                        <div className="relative min-w-0 sm:col-span-3 lg:col-span-1">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search sections..."
                                aria-label="Search sections"
                                className="h-10 pl-9"
                            />
                        </div>

                        <div className="min-w-0 sm:col-span-2 lg:col-span-1">
                            <Select
                                value={yearFilter}
                                onValueChange={(value) => {
                                    setYearFilter(value ?? ALL_YEARS);
                                }}
                            >
                                <SelectTrigger
                                    className="h-10 w-full"
                                    aria-label="Filter by academic year"
                                >
                                    <SelectValue placeholder="All academic years">
                                        {yearFilter === ALL_YEARS
                                            ? "All academic years"
                                            : academicYearById.get(Number(yearFilter))
                                                ? getAcademicYearLabel(
                                                    academicYearById.get(Number(yearFilter))!,
                                                )
                                                : "All academic years"}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={ALL_YEARS}>
                                        All academic years
                                    </SelectItem>
                                    {academicYears.map((year) => (
                                        <SelectItem
                                            key={year.id}
                                            value={String(year.id)}
                                        >
                                            {getAcademicYearLabel(year)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => void loadData()}
                            disabled={loading}
                            className="h-10 w-full sm:col-span-1 sm:w-10 sm:justify-self-end lg:col-span-1 lg:justify-self-auto"
                            aria-label="Refresh sections"
                            title="Refresh"
                        >
                            <RefreshCw
                                className={`size-4 ${loading ? "animate-spin" : ""}`}
                            />
                        </Button>
                    </div>
                </CardHeader>

                <CardContent className="p-0">
                    {!loading && academicYears.length === 0 && !error && (
                        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
                            <GraduationCap className="size-10 text-muted-foreground" />
                            <h3 className="font-semibold">No academic years yet</h3>
                            <p className="max-w-md text-sm text-muted-foreground">
                                Create an academic year before adding sections.
                            </p>
                        </div>
                    )}

                    {loading ? (
                        <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted-foreground">
                            <LoaderCircle className="size-5 animate-spin" />
                            Loading sections...
                        </div>
                    ) : academicYears.length > 0 && visibleSections.length === 0 ? (
                        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                                <Search className="size-5 text-muted-foreground" />
                            </div>
                            <h3 className="font-semibold">No sections found</h3>
                            <p className="max-w-md text-sm text-muted-foreground">
                                {search
                                    ? "Try another search term or clear your search."
                                    : "Add a section to this academic year to get started."}
                            </p>
                            {!search && (
                                <Button
                                    variant="outline"
                                    onClick={openCreateDialog}
                                >
                                    <Plus className="mr-2 size-4" />
                                    Add Section
                                </Button>
                            )}
                        </div>
                    ) : (
                        <>
                            {/* Mobile cards */}
                            <div className="space-y-3 p-4 md:hidden">
                                {visibleSections.map((section) => {
                                    const year = academicYearById.get(
                                        section.academic_year_id,
                                    );

                                    return (
                                        <div
                                            key={section.id}
                                            className="space-y-3 rounded-xl border border-border/60 bg-card p-4"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="wrap-break-word font-semibold">
                                                        {section.name}
                                                    </p>
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        Section ID: {section.id}
                                                    </p>
                                                </div>
                                                <Badge variant="secondary">
                                                    Section
                                                </Badge>
                                            </div>

                                            <div className="space-y-1 text-sm">
                                                <p className="text-xs text-muted-foreground">
                                                    Academic year
                                                </p>
                                                <p className="wrap-break-word">
                                                    {year
                                                        ? getAcademicYearLabel(year)
                                                        : `Academic year #${section.academic_year_id}`}
                                                </p>
                                            </div>

                                            <div className="flex justify-end gap-2 border-t border-border/60 pt-3">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => openEditDialog(section)}
                                                >
                                                    <Pencil className="mr-2 size-4" />
                                                    Edit
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setDeleteTarget(section)}
                                                    className="text-destructive hover:text-destructive"
                                                >
                                                    <Trash2 className="mr-2 size-4" />
                                                    Delete
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Desktop table */}
                            <div className="hidden overflow-x-auto md:block">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-20">ID</TableHead>
                                            <TableHead>Section name</TableHead>
                                            <TableHead>Academic year</TableHead>
                                            <TableHead className="w-36 text-right">
                                                Actions
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {visibleSections.map((section) => {
                                            const year = academicYearById.get(
                                                section.academic_year_id,
                                            );

                                            return (
                                                <TableRow key={section.id}>
                                                    <TableCell className="font-mono text-muted-foreground">
                                                        {section.id}
                                                    </TableCell>
                                                    <TableCell className="font-medium">
                                                        {section.name}
                                                    </TableCell>
                                                    <TableCell>
                                                        {year
                                                            ? getAcademicYearLabel(year)
                                                            : `Academic year #${section.academic_year_id}`}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex justify-end gap-1">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => openEditDialog(section)}
                                                                aria-label={`Edit ${section.name}`}
                                                            >
                                                                <Pencil className="size-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => setDeleteTarget(section)}
                                                                aria-label={`Delete ${section.name}`}
                                                                className="text-destructive hover:text-destructive"
                                                            >
                                                                <Trash2 className="size-4" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Create / Edit dialog */}
            <Dialog
                open={dialogOpen}
                onOpenChange={(open) => {
                    if (saving) return;
                    setDialogOpen(open);
                    if (!open) setError("");
                }}
            >
                <DialogContent className="w-[calc(100%-2rem)] rounded-xl sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editingSection ? "Edit section" : "Create section"}
                        </DialogTitle>
                        <DialogDescription>
                            {editingSection
                                ? "Update the section name or its academic year."
                                : "Add a section to an existing academic year."}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        {error && (
                            <div
                                role="alert"
                                className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                            >
                                <CircleAlert className="size-4 shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="section-academic-year">
                                Academic year
                            </Label>
                            <Select
                                value={academicYearId}
                                onValueChange={(value) => {
                                    setAcademicYearId(value ?? "");
                                }}
                                disabled={saving}
                            >
                                <SelectTrigger
                                    id="section-academic-year"
                                    className="w-full"
                                >
                                    <SelectValue placeholder="Select an academic year">
                                        {academicYears.find(
                                            (year) => String(year.id) === academicYearId,
                                        )
                                            ? getAcademicYearLabel(
                                                academicYears.find(
                                                    (year) => String(year.id) === academicYearId,
                                                )!,
                                            )
                                            : "Select an academic year"}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {academicYears.map((year) => (
                                        <SelectItem
                                            key={year.id}
                                            value={String(year.id)}
                                        >
                                            {getAcademicYearLabel(year)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="section-name">Section name</Label>
                            <Input
                                id="section-name"
                                value={sectionName}
                                onChange={(event) => setSectionName(event.target.value)}
                                placeholder="e.g. A, B, Section 1"
                                maxLength={100}
                                autoComplete="off"
                                disabled={saving}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" && !saving) {
                                        event.preventDefault();
                                        void handleSave();
                                    }
                                }}
                            />
                            <p className="text-xs text-muted-foreground">
                                Maximum 100 characters.
                            </p>
                        </div>
                    </div>

                    <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDialogOpen(false)}
                            disabled={saving}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={() => void handleSave()}
                            disabled={saving || academicYears.length === 0}
                            className="bg-violet-600 text-white hover:bg-violet-700"
                        >
                            {saving && (
                                <LoaderCircle className="mr-2 size-4 animate-spin" />
                            )}
                            {editingSection ? "Save changes" : "Create section"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete confirmation */}
            <AlertDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!deleting && !open) setDeleteTarget(null);
                }}
            >
                <AlertDialogContent className="w-[calc(100%-2rem)] rounded-xl sm:max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete section?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete{" "}
                            <span className="font-semibold text-foreground">
                                {deleteTarget?.name}
                            </span>
                            ? This action cannot be undone. If the section is
                            referenced by existing records, the server may reject
                            the deletion.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            disabled={deleting}
                            onClick={(event) => {
                                event.preventDefault();
                                void handleDelete();
                            }}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting && (
                                <LoaderCircle className="mr-2 size-4 animate-spin" />
                            )}
                            Delete section
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}