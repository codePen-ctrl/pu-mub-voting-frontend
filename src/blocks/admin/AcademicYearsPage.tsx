
import { useCallback, useEffect, useState, type FormEvent } from "react";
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

import {
    academicYearsApi,
    type AcademicYear,
    type AcademicYearInput,
    type AcademicYearDepartment,
} from "@/api/academic-years-api";
import { departmentsApi } from "@/api/departments-api";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";

type DialogMode = "create" | "edit" | null;

const ALL_DEPARTMENTS = "all";

function getErrorMessage(error: unknown): string {
    return error instanceof Error
        ? error.message
        : "Something went wrong. Please try again.";
}

function formatDate(value: string): string {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    }).format(date);
}

export default function AcademicYearsPage() {
    const [years, setYears] = useState<AcademicYear[]>([]);
    const [departments, setDepartments] = useState<AcademicYearDepartment[]>([]);

    const [search, setSearch] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState(ALL_DEPARTMENTS);

    const [loading, setLoading] = useState(true);
    const [departmentsLoading, setDepartmentsLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [dialogMode, setDialogMode] = useState<DialogMode>(null);
    const [selectedYear, setSelectedYear] = useState<AcademicYear | null>(null);
    const [yearToDelete, setYearToDelete] = useState<AcademicYear | null>(null);

    const [departmentId, setDepartmentId] = useState("");
    const [name, setName] = useState("");

    const [formError, setFormError] = useState("");
    const [pageError, setPageError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const loadDepartments = useCallback(async () => {
        setDepartmentsLoading(true);

        try {
            const result = await departmentsApi.list();
            setDepartments(result);
        } catch (error) {
            setPageError(getErrorMessage(error));
        } finally {
            setDepartmentsLoading(false);
        }
    }, []);

    const loadYears = useCallback(async (
        searchTerm: string,
        selectedDepartment: string,
    ) => {
        setLoading(true);
        setPageError("");

        try {
            const result = await academicYearsApi.list(
                searchTerm,
                selectedDepartment === ALL_DEPARTMENTS
                    ? null
                    : Number(selectedDepartment),
            );

            setYears(result);
        } catch (error) {
            setPageError(getErrorMessage(error));
            setYears([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => void loadDepartments(), 0);
        return () => clearTimeout(timer);
    }, [loadDepartments]);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            void loadYears(search, departmentFilter);
        }, 300);

        return () => window.clearTimeout(timeoutId);
    }, [search, departmentFilter, loadYears]);

    function openCreateDialog() {
        setSelectedYear(null);
        setDepartmentId(
            departmentFilter !== ALL_DEPARTMENTS
                ? departmentFilter
                : departments.length === 1
                  ? String(departments[0].id)
                  : "",
        );
        setName("");
        setFormError("");
        setDialogMode("create");
    }

    function openEditDialog(year: AcademicYear) {
        setSelectedYear(year);
        setDepartmentId(String(year.department_id));
        setName(year.name);
        setFormError("");
        setDialogMode("edit");
    }

    function closeFormDialog() {
        if (saving) return;

        setDialogMode(null);
        setSelectedYear(null);
        setFormError("");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError("");
        setSuccessMessage("");

        const parsedDepartmentId = Number(departmentId);
        const trimmedName = name.trim();

        if (
            !departmentId ||
            !Number.isSafeInteger(parsedDepartmentId) ||
            parsedDepartmentId < 1
        ) {
            setFormError("Please select a department.");
            return;
        }

        if (!trimmedName) {
            setFormError("Academic year name is required.");
            return;
        }

        if (trimmedName.length > 100) {
            setFormError("Academic year name cannot exceed 100 characters.");
            return;
        }

        const input: AcademicYearInput = {
            department_id: parsedDepartmentId,
            name: trimmedName,
        };

        setSaving(true);

        try {
            if (dialogMode === "edit" && selectedYear) {
                await academicYearsApi.update(selectedYear.id, input);
                setSuccessMessage("Academic year updated successfully.");
            } else {
                await academicYearsApi.create(input);
                setSuccessMessage("Academic year created successfully.");
            }

            setDialogMode(null);
            setSelectedYear(null);
            setName("");

            await loadYears(search, departmentFilter);
        } catch (error) {
            setFormError(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (!yearToDelete) return;

        setDeleting(true);
        setPageError("");
        setSuccessMessage("");

        try {
            await academicYearsApi.delete(yearToDelete.id);

            setSuccessMessage(
                `${yearToDelete.name} was deleted successfully.`,
            );
            setYearToDelete(null);

            await loadYears(search, departmentFilter);
        } catch (error) {
            setPageError(getErrorMessage(error));
            setYearToDelete(null);
        } finally {
            setDeleting(false);
        }
    }

    function getDepartmentName(year: AcademicYear): string {
        return (
            year.department?.name ??
            departments.find(
                (department) => department.id === year.department_id,
            )?.name ??
            `Department #${year.department_id}`
        );
    }

    function getDepartmentCode(year: AcademicYear): string {
        return (
            year.department?.code ??
            departments.find(
                (department) => department.id === year.department_id,
            )?.code ??
            "—"
        );
    }

    return (
        <div className="min-h-full space-y-6 bg-background p-4 text-foreground sm:p-6 lg:p-8">
            {/* Page heading */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <GraduationCap className="size-6" />
                    </div>

                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                                Academic Years
                            </h1>
                            <Badge variant="secondary">Administration</Badge>
                        </div>

                        <p className="text-sm text-muted-foreground">
                            Organize academic years within each department.
                        </p>
                    </div>
                </div>

                <Button
                    onClick={openCreateDialog}
                    disabled={departmentsLoading || departments.length === 0}
                    className="gap-2"
                >
                    <Plus className="size-4" />
                    Add academic year
                </Button>
            </div>

            {/* Success feedback */}
            {successMessage && (
                <div
                    role="status"
                    className="flex items-start gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-600 dark:text-emerald-400"
                >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                    <p className="flex-1">{successMessage}</p>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSuccessMessage("")}
                    >
                        Dismiss
                    </Button>
                </div>
            )}

            {/* Error feedback */}
            {pageError && (
                <div
                    role="alert"
                    className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center"
                >
                    <CircleAlert className="size-5 shrink-0 text-destructive" />
                    <p className="flex-1 text-sm text-destructive">{pageError}</p>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            void loadDepartments();
                            void loadYears(search, departmentFilter);
                        }}
                        disabled={loading || departmentsLoading}
                        className="gap-2"
                    >
                        <RefreshCw
                            className={`size-3.5 ${
                                loading || departmentsLoading ? "animate-spin" : ""
                            }`}
                        />
                        Retry
                    </Button>
                </div>
            )}

            {/* Summary cards */}
            <div className="grid gap-4 sm:grid-cols-2">
                <Card className="border-border/70 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardDescription>Academic years found</CardDescription>
                        <BookOpen className="size-5 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tracking-tight">
                            {loading ? "—" : years.length}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Matching your current filters
                        </p>
                    </CardContent>
                </Card>

                <Card className="border-border/70 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardDescription>Departments</CardDescription>
                        <GraduationCap className="size-5 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold tracking-tight">
                            {departmentsLoading ? "—" : departments.length}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Available for academic year assignment
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Academic years list */}
            <Card className="overflow-hidden border-border/70 shadow-sm">
                
                <CardHeader className="flex flex-col gap-4 border-b border-border/60 bg-muted/20 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 space-y-1">
                        <CardTitle className="text-lg font-semibold tracking-tight">
                            All academic years
                        </CardTitle>
                        <CardDescription>
                            Create, edit, and organize academic years by department.
                        </CardDescription>
                    </div>

                    <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.5rem] lg:w-auto lg:min-w-0 lg:flex-1 lg:max-w-2xl">
                        {/* Search */}
                        <div className="relative min-w-0 sm:col-span-3 lg:col-span-1">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search academic years..."
                                aria-label="Search academic years"
                                className="h-10 w-full border-border/70 bg-background pl-9 shadow-none focus-visible:ring-primary/30"
                            />
                        </div>

                        {/* Department filter */}
                        <div className="min-w-0 sm:col-span-2 lg:col-span-1">
                            <Select
                                value={departmentFilter}
                                onValueChange={(value) => {
                                    setDepartmentFilter(value ?? ALL_DEPARTMENTS);
                                }}
                                disabled={departmentsLoading}
                            >
                                <SelectTrigger
                                    className="h-10 w-full min-w-0 bg-background border border-border"
                                    aria-label="Filter by department"
                                >
                                    <SelectValue placeholder="All departments">
                                        {departmentFilter === ALL_DEPARTMENTS
                                            ? "All departments"
                                            : (() => {
                                                const department = departments.find(
                                                    (item) =>
                                                        String(item.id) === departmentFilter,
                                                );

                                                return department
                                                    ? `${department.code} — ${department.name}`
                                                    : "All departments";
                                            })()}
                                    </SelectValue>
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectItem value={ALL_DEPARTMENTS}>
                                        All departments
                                    </SelectItem>
                                    {departments.map((department) => (
                                        <SelectItem
                                            key={department.id}
                                            value={String(department.id)}
                                        >
                                            {department.code} — {department.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Refresh */}
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => {
                                void loadYears(search, departmentFilter);
                            }}
                            disabled={loading}
                            aria-label="Refresh academic years"
                            title="Refresh academic years"
                            className="size-10 w-full bg-background sm:col-span-1 sm:w-10 sm:justify-self-end lg:col-span-1 lg:justify-self-auto"
                        >
                            <RefreshCw
                                className={`size-4 ${loading ? "animate-spin" : ""}`}
                            />
                        </Button>
                    </div>
                </CardHeader>


                <CardContent className="p-0">
                    {departments.length === 0 && !departmentsLoading ? (
                        <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
                            <div className="flex size-14 items-center justify-center rounded-2xl border border-border/70 bg-muted/40">
                                <GraduationCap className="size-6 text-muted-foreground" />
                            </div>
                            <h3 className="mt-4 font-semibold tracking-tight">
                                Create a department first
                            </h3>
                            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                Academic years must belong to a department. Add
                                a department before creating academic years.
                            </p>
                        </div>
                    ) : loading || departmentsLoading ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6">
                            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10">
                                <LoaderCircle className="size-6 animate-spin text-primary" />
                            </div>
                            <div className="text-center">
                                <p className="font-medium">
                                    Loading academic years
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Please wait while we fetch your data.
                                </p>
                            </div>
                        </div>
                    ) : years.length === 0 ? (
                        <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
                            <div className="flex size-14 items-center justify-center rounded-2xl border border-border/70 bg-muted/40">
                                {search.trim() ||
                                departmentFilter !== ALL_DEPARTMENTS ? (
                                    <Search className="size-6 text-muted-foreground" />
                                ) : (
                                    <BookOpen className="size-6 text-muted-foreground" />
                                )}
                            </div>

                            <h3 className="mt-4 font-semibold tracking-tight">
                                {search.trim() ||
                                departmentFilter !== ALL_DEPARTMENTS
                                    ? "No matching academic years"
                                    : "No academic years yet"}
                            </h3>

                            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                {search.trim() ||
                                departmentFilter !== ALL_DEPARTMENTS
                                    ? "Try another search or select a different department."
                                    : "Create an academic year to start organizing sections."}
                            </p>

                            {!search.trim() &&
                                departmentFilter === ALL_DEPARTMENTS && (
                                    <Button
                                        className="mt-5 gap-2"
                                        onClick={openCreateDialog}
                                    >
                                        <Plus className="size-4" />
                                        Add academic year
                                    </Button>
                                )}
                        </div>
                    ) : (
                        <>
                            {/* Responsive cards on mobile and tablet */}
                            <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4 lg:hidden">
                                {years.map((year) => (
                                    <Card
                                        key={year.id}
                                        className="group gap-0 border-border/70 shadow-none transition-all duration-200 hover:border-primary/30 hover:shadow-md"
                                    >
                                        <CardContent className="p-4">
                                            <div className="flex items-start gap-3">
                                                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                                                    <BookOpen className="size-5" />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <h3 className="wrap-break-word font-semibold leading-snug tracking-tight">
                                                        {year.name}
                                                    </h3>
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        Academic year #{year.id}
                                                    </p>
                                                </div>

                                                <Badge
                                                    variant="outline"
                                                    className="shrink-0 font-mono text-xs"
                                                >
                                                    {getDepartmentCode(year)}
                                                </Badge>
                                            </div>

                                            <div className="mt-4 rounded-lg bg-muted/40 p-3">
                                                <p className="text-xs text-muted-foreground">
                                                    Department
                                                </p>
                                                <p className="mt-1 wrap-break-word text-sm font-medium">
                                                    {getDepartmentName(year)}
                                                </p>
                                            </div>

                                            <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/60 pt-3">
                                                <div className="min-w-0">
                                                    <p className="text-xs text-muted-foreground">
                                                        Created on
                                                    </p>
                                                    <p className="mt-0.5 text-sm font-medium">
                                                        {formatDate(year.created_at)}
                                                    </p>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-1">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        aria-label={`Edit ${year.name}`}
                                                        title="Edit academic year"
                                                        onClick={() =>
                                                            openEditDialog(year)
                                                        }
                                                        className="size-9"
                                                    >
                                                        <Pencil className="size-4" />
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        aria-label={`Delete ${year.name}`}
                                                        title="Delete academic year"
                                                        onClick={() =>
                                                            setYearToDelete(year)
                                                        }
                                                        className="size-9 border-destructive/20 text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>

                            {/* Desktop table */}
                            <div className="hidden overflow-x-auto lg:block">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-muted/30 hover:bg-muted/30">
                                            <TableHead className="h-12 pl-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                Academic year
                                            </TableHead>
                                            <TableHead className="h-12 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                Department
                                            </TableHead>
                                            <TableHead className="h-12 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                Created date
                                            </TableHead>
                                            <TableHead className="h-12 pr-6 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                Actions
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>

                                    <TableBody>
                                        {years.map((year) => (
                                            <TableRow
                                                key={year.id}
                                                className="group border-border/50 transition-colors hover:bg-muted/30"
                                            >
                                                <TableCell className="py-4 pl-6">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                                                            <BookOpen className="size-5" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="font-semibold tracking-tight">
                                                                {year.name}
                                                            </p>
                                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                                ID #{year.id}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </TableCell>

                                                <TableCell className="py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
                                                            <GraduationCap className="size-4" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="font-medium">
                                                                {getDepartmentName(year)}
                                                            </p>
                                                            <Badge
                                                                variant="outline"
                                                                className="mt-1 font-mono text-xs"
                                                            >
                                                                {getDepartmentCode(year)}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                </TableCell>

                                                <TableCell className="py-4 text-sm text-muted-foreground">
                                                    {formatDate(year.created_at)}
                                                </TableCell>

                                                <TableCell className="py-4 pr-6">
                                                    <div className="flex justify-end gap-1 opacity-80 transition-opacity group-hover:opacity-100">
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            aria-label={`Edit ${year.name}`}
                                                            title="Edit academic year"
                                                            onClick={() =>
                                                                openEditDialog(year)
                                                            }
                                                            className="size-9 rounded-lg hover:bg-primary/10 hover:text-primary"
                                                        >
                                                            <Pencil className="size-4" />
                                                        </Button>

                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            aria-label={`Delete ${year.name}`}
                                                            title="Delete academic year"
                                                            onClick={() =>
                                                                setYearToDelete(year)
                                                            }
                                                            className="size-9 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                        >
                                                            <Trash2 className="size-4" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Create / edit dialog */}
            <Dialog
                open={dialogMode !== null}
                onOpenChange={(open) => {
                    if (!open) closeFormDialog();
                }}
            >
                <DialogContent className="sm:max-w-120">
                    <DialogHeader>
                        <DialogTitle>
                            {dialogMode === "edit"
                                ? "Edit academic year"
                                : "Create academic year"}
                        </DialogTitle>
                        <DialogDescription>
                            {dialogMode === "edit"
                                ? "Update the academic year and its department."
                                : "Choose a department and enter the academic year name."}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {formError && (
                            <div
                                role="alert"
                                className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                            >
                                <CircleAlert className="mt-0.5 size-4 shrink-0" />
                                <p>{formError}</p>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="academic-year-department">
                                Department
                            </Label>

                            <Select
                                value={departmentId}
                                onValueChange={(value) => {
                                    setDepartmentId(value ?? "");
                                }}
                                disabled={saving || departmentsLoading}
                            >
                                <SelectTrigger
                                    id="academic-year-department"
                                    className="w-full"
                                >
                                    <SelectValue placeholder="Select a department">
                                        {departmentId
                                            ? departments.find(
                                                (department) =>
                                                    String(department.id) === departmentId,
                                            )
                                                ? `${
                                                        departments.find(
                                                            (department) =>
                                                                String(department.id) === departmentId,
                                                        )!.code
                                                    } — ${
                                                        departments.find(
                                                            (department) =>
                                                                String(department.id) === departmentId,
                                                        )!.name
                                                    }`
                                                : "Select a department"
                                            : "Select a department"}
                                    </SelectValue>
                                </SelectTrigger>

                                <SelectContent>
                                    {departments.map((department) => (
                                        <SelectItem
                                            key={department.id}
                                            value={String(department.id)}
                                        >
                                            {department.code} — {department.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <p className="text-xs text-muted-foreground">
                                Every academic year belongs to one department.
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="academic-year-name">
                                Academic year name
                            </Label>
                            <Input
                                id="academic-year-name"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="e.g. First Year"
                                maxLength={100}
                                autoComplete="off"
                                required
                                disabled={saving}
                            />
                            <p className="text-xs text-muted-foreground">
                                Use names such as First Year, Second Year, or
                                Final Year.
                            </p>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={closeFormDialog}
                                disabled={saving}
                            >
                                Cancel
                            </Button>

                            <Button
                                type="submit"
                                disabled={saving || departments.length === 0}
                            >
                                {saving ? (
                                    <LoaderCircle className="mr-2 size-4 animate-spin" />
                                ) : (
                                    <CheckCircle2 className="mr-2 size-4" />
                                )}
                                {saving
                                    ? "Saving..."
                                    : dialogMode === "edit"
                                      ? "Save changes"
                                      : "Create academic year"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete confirmation */}
            <AlertDialog
                open={yearToDelete !== null}
                onOpenChange={(open) => {
                    if (!open && !deleting) setYearToDelete(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete academic year?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <span className="font-semibold text-foreground">
                                {yearToDelete?.name}
                            </span>{" "}
                            from{" "}
                            <span className="font-semibold text-foreground">
                                {yearToDelete
                                    ? getDepartmentName(yearToDelete)
                                    : ""}
                            </span>
                            . This action cannot be undone. Deletion may be
                            blocked if sections or other records depend on it.
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                void handleDelete();
                            }}
                            disabled={deleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting && (
                                <LoaderCircle className="mr-2 size-4 animate-spin" />
                            )}
                            Delete academic year
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}