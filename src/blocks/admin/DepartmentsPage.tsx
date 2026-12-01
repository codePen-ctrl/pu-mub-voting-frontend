
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
    Building2,
    CheckCircle2,
    CircleAlert,
    LoaderCircle,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Trash2,
} from "lucide-react";

import {
    departmentsApi,
    type Department,
    type DepartmentInput,
} from "@/api/departments-api";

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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

type DialogMode = "create" | "edit" | null;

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

export default function DepartmentsPage() {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [dialogMode, setDialogMode] = useState<DialogMode>(null);
    const [selectedDepartment, setSelectedDepartment] =
        useState<Department | null>(null);
    const [departmentToDelete, setDepartmentToDelete] =
        useState<Department | null>(null);

    const [code, setCode] = useState("");
    const [name, setName] = useState("");
    const [formError, setFormError] = useState("");
    const [pageError, setPageError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const loadDepartments = useCallback(async (searchTerm: string) => {
        setLoading(true);
        setPageError("");

        try {
            const result = await departmentsApi.list(searchTerm);
            setDepartments(result);
        } catch (error) {
            setPageError(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            void loadDepartments(search);
        }, 300);

        return () => window.clearTimeout(timeoutId);
    }, [search, loadDepartments]);

    function openCreateDialog() {
        setSelectedDepartment(null);
        setCode("");
        setName("");
        setFormError("");
        setDialogMode("create");
    }

    function openEditDialog(department: Department) {
        setSelectedDepartment(department);
        setCode(department.code);
        setName(department.name);
        setFormError("");
        setDialogMode("edit");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError("");
        setSuccessMessage("");

        const input: DepartmentInput = {
            code: code.trim(),
            name: name.trim(),
        };

        if (!input.code || !input.name) {
            setFormError("Department code and name are required.");
            return;
        }

        if (input.code.length > 100) {
            setFormError("Department code cannot exceed 100 characters.");
            return;
        }

        if (input.name.length > 200) {
            setFormError("Department name cannot exceed 200 characters.");
            return;
        }

        setSaving(true);

        try {
            if (dialogMode === "edit" && selectedDepartment) {
                await departmentsApi.update(selectedDepartment.id, input);
                setSuccessMessage("Department updated successfully.");
            } else {
                await departmentsApi.create(input);
                setSuccessMessage("Department created successfully.");
            }

            setDialogMode(null);
            setSelectedDepartment(null);
            setCode("");
            setName("");

            await loadDepartments(search);
        } catch (error) {
            setFormError(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (!departmentToDelete) return;

        setDeleting(true);
        setPageError("");
        setSuccessMessage("");

        try {
            await departmentsApi.delete(departmentToDelete.id);

            setSuccessMessage(
                `${departmentToDelete.name} was deleted successfully.`,
            );
            setDepartmentToDelete(null);

            await loadDepartments(search);
        } catch (error) {
            setPageError(getErrorMessage(error));
            setDepartmentToDelete(null);
        } finally {
            setDeleting(false);
        }
    }

    return (
        <div className="min-h-full space-y-6 bg-background p-4 text-foreground sm:p-6 lg:p-8">
            {/* Page heading */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Building2 className="size-6" />
                    </div>

                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                                Departments
                            </h1>
                            <Badge variant="secondary">Administration</Badge>
                        </div>

                        <p className="text-sm text-muted-foreground">
                            Manage your institution's academic departments.
                        </p>
                    </div>
                </div>

                <Button onClick={openCreateDialog} className="gap-2">
                    <Plus className="size-4" />
                    Add department
                </Button>
            </div>

            {/* Feedback */}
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

            {pageError && (
                <div
                    role="alert"
                    className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center"
                >
                    <CircleAlert className="size-5 shrink-0 text-destructive" />
                    <p className="flex-1 text-sm text-destructive">
                        {pageError}
                    </p>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void loadDepartments(search)}
                        disabled={loading}
                        className="gap-2"
                    >
                        <RefreshCw
                            className={`size-3.5 ${loading ? "animate-spin" : ""}`}
                        />
                        Retry
                    </Button>
                </div>
            )}

            {/* Summary */}
            <div className="grid gap-4 sm:grid-cols-2">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardDescription>Departments found</CardDescription>
                        <Building2 className="size-5 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">
                            {loading ? "—" : departments.length}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Matching your current search
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardDescription>Academic hierarchy</CardDescription>
                        <Building2 className="size-5 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                            <Badge variant="outline">Departments</Badge>
                            <span className="text-muted-foreground">→</span>
                            <Badge variant="secondary">Academic years</Badge>
                            <span className="text-muted-foreground">→</span>
                            <Badge variant="secondary">Sections</Badge>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                            Organize students by department, academic year,
                            and section.
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Department table */}
            <Card className="overflow-hidden border-border/70 shadow-sm">
                <CardHeader className="flex flex-col gap-4 border-b border-border/60 bg-muted/20 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-1">
                        <CardTitle className="text-lg font-semibold tracking-tight">
                            All departments
                        </CardTitle>
                        <CardDescription>
                            Manage department details and academic organization.
                        </CardDescription>
                    </div>

                    <div className="flex w-full gap-2 lg:w-auto">
                        <div className="relative min-w-0 flex-1 lg:w-80 lg:flex-none">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search departments..."
                                aria-label="Search departments"
                                className="h-10 border-border/70 bg-background pl-9 shadow-none focus-visible:ring-primary/30"
                            />
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => void loadDepartments(search)}
                            disabled={loading}
                            aria-label="Refresh departments"
                            title="Refresh departments"
                            className="size-10 shrink-0 bg-background"
                        >
                            <RefreshCw
                                className={`size-4 ${loading ? "animate-spin" : ""}`}
                            />
                        </Button>
                    </div>
                </CardHeader>

                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6">
                            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10">
                                <LoaderCircle className="size-6 animate-spin text-primary" />
                            </div>
                            <div className="text-center">
                                <p className="font-medium">
                                    Loading departments
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Please wait while we fetch your data.
                                </p>
                            </div>
                        </div>
                    ) : departments.length === 0 ? (
                        <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
                            <div className="flex size-14 items-center justify-center rounded-2xl border border-border/70 bg-muted/40">
                                {search.trim() ? (
                                    <Search className="size-6 text-muted-foreground" />
                                ) : (
                                    <Building2 className="size-6 text-muted-foreground" />
                                )}
                            </div>

                            <h3 className="mt-4 font-semibold tracking-tight">
                                {search.trim()
                                    ? "No matching departments"
                                    : "No departments yet"}
                            </h3>

                            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                {search.trim()
                                    ? "Try another department name or code."
                                    : "Create your first department to start organizing academic years and sections."}
                            </p>

                            {!search.trim() && (
                                <Button
                                    className="mt-5 gap-2"
                                    onClick={openCreateDialog}
                                >
                                    <Plus className="size-4" />
                                    Add department
                                </Button>
                            )}
                        </div>
                    ) : (
                        <>
                            {/* Mobile and small-screen cards */}
                            <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4 lg:hidden">
                                {departments.map((department) => (
                                    <Card
                                        key={department.id}
                                        className="group gap-0 border-border/70 bg-card shadow-none transition-all duration-200 hover:border-primary/30 hover:shadow-md"
                                    >
                                        <CardContent className="p-4">
                                            <div className="flex items-start gap-3">
                                                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                                                    <Building2 className="size-5" />
                                                </div>

                                                <div className="min-w-0 flex-1 pt-0.5">
                                                    <h3 className="break-words font-semibold leading-snug tracking-tight">
                                                        {department.name}
                                                    </h3>
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        Department ID:{" "}
                                                        {department.id}
                                                    </p>
                                                </div>

                                                <Badge
                                                    variant="outline"
                                                    className="shrink-0 font-mono text-xs"
                                                >
                                                    {department.code}
                                                </Badge>
                                            </div>

                                            <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/60 pt-3">
                                                <div className="min-w-0">
                                                    <p className="text-xs text-muted-foreground">
                                                        Created on
                                                    </p>
                                                    <p className="mt-0.5 text-sm font-medium">
                                                        {formatDate(
                                                            department.created_at,
                                                        )}
                                                    </p>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-1">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        aria-label={`Edit ${department.name}`}
                                                        title="Edit department"
                                                        onClick={() =>
                                                            openEditDialog(
                                                                department,
                                                            )
                                                        }
                                                        className="size-9"
                                                    >
                                                        <Pencil className="size-4" />
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        aria-label={`Delete ${department.name}`}
                                                        title="Delete department"
                                                        onClick={() =>
                                                            setDepartmentToDelete(
                                                                department,
                                                            )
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

                            {/* Premium desktop table */}
                            <div className="hidden overflow-x-auto lg:block">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-muted/30 hover:bg-muted/30">
                                            <TableHead className="h-12 pl-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                Department
                                            </TableHead>
                                            <TableHead className="h-12 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                Code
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
                                        {departments.map((department) => (
                                            <TableRow
                                                key={department.id}
                                                className="group border-border/50 transition-colors hover:bg-muted/30"
                                            >
                                                <TableCell className="py-4 pl-6">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                                                            <Building2 className="size-5" />
                                                        </div>

                                                        <div className="min-w-0">
                                                            <p className="font-semibold tracking-tight">
                                                                {department.name}
                                                            </p>
                                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                                ID #{department.id}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </TableCell>

                                                <TableCell className="py-4">
                                                    <Badge
                                                        variant="outline"
                                                        className="border-border/80 bg-background px-2.5 py-1 font-mono text-xs font-medium"
                                                    >
                                                        {department.code}
                                                    </Badge>
                                                </TableCell>

                                                <TableCell className="py-4 text-sm text-muted-foreground">
                                                    {formatDate(
                                                        department.created_at,
                                                    )}
                                                </TableCell>

                                                <TableCell className="py-4 pr-6">
                                                    <div className="flex justify-end gap-1 opacity-80 transition-opacity group-hover:opacity-100">
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            aria-label={`Edit ${department.name}`}
                                                            title="Edit department"
                                                            onClick={() =>
                                                                openEditDialog(
                                                                    department,
                                                                )
                                                            }
                                                            className="size-9 rounded-lg hover:bg-primary/10 hover:text-primary"
                                                        >
                                                            <Pencil className="size-4" />
                                                        </Button>

                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            aria-label={`Delete ${department.name}`}
                                                            title="Delete department"
                                                            onClick={() =>
                                                                setDepartmentToDelete(
                                                                    department,
                                                                )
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
                onOpenChange={(open: any) => {
                    if (!open && !saving) {
                        setDialogMode(null);
                        setSelectedDepartment(null);
                        setFormError("");
                    }
                }}
            >
                <DialogContent className="sm:max-w-120">
                    <DialogHeader>
                        <DialogTitle>
                            {dialogMode === "edit"
                                ? "Edit department"
                                : "Create department"}
                        </DialogTitle>
                        <DialogDescription>
                            {dialogMode === "edit"
                                ? "Update the department's information."
                                : "Enter the details for the new academic department."}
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
                            <Label htmlFor="department-code">
                                Department code
                            </Label>
                            <Input
                                id="department-code"
                                value={code}
                                onChange={(event) =>
                                    setCode(event.target.value)
                                }
                                placeholder="e.g. CSE"
                                maxLength={100}
                                autoComplete="off"
                                required
                                disabled={saving}
                            />
                            <p className="text-xs text-muted-foreground">
                                Must be unique. Maximum 100 characters.
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="department-name">
                                Department name
                            </Label>
                            <Input
                                id="department-name"
                                value={name}
                                onChange={(event) =>
                                    setName(event.target.value)
                                }
                                placeholder="e.g. Computer Science"
                                maxLength={200}
                                autoComplete="off"
                                required
                                disabled={saving}
                            />
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDialogMode(null)}
                                disabled={saving}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={saving}>
                                {saving ? (
                                    <LoaderCircle className="mr-2 size-4 animate-spin" />
                                ) : (
                                    <CheckCircle2 className="mr-2 size-4" />
                                )}
                                {saving
                                    ? "Saving..."
                                    : dialogMode === "edit"
                                      ? "Save changes"
                                      : "Create department"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete confirmation */}
            <AlertDialog
                open={departmentToDelete !== null}
                onOpenChange={(open: any) => {
                    if (!open && !deleting) {
                        setDepartmentToDelete(null);
                    }
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete department?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <span className="font-semibold text-foreground">
                                {departmentToDelete?.name}
                            </span>{" "}
                            (
                            <span className="font-mono">
                                {departmentToDelete?.code}
                            </span>
                            ). This action cannot be undone. Deletion may be
                            blocked if this department has academic years.
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(event: any) => {
                                event.preventDefault();
                                void handleDelete();
                            }}
                            disabled={deleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting && (
                                <LoaderCircle className="mr-2 size-4 animate-spin" />
                            )}
                            Delete department
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
