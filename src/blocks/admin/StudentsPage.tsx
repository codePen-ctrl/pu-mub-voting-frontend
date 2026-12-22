
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  GraduationCap,
  LoaderCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";

import { studentsApi } from "@/api/students-api";
import type { Student } from "@/api/students-api";
import { ApiError } from "@/api/api-types";
import StudentScopeSelector from "@/blocks/admin/StudentScopeSelector";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PAGE_SIZE = 10;

type AccountStatus = "ACTIVE" | "SUSPENDED";

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

function isVerified(value: Student["email_verified"]): boolean {
  return value === true || value === 1;
}

function getAccountStatus(student: Student): AccountStatus {
  return String(student.status).toUpperCase() === "SUSPENDED"
    ? "SUSPENDED"
    : "ACTIVE";
}

function isActive(student: Student): boolean {
  return getAccountStatus(student) === "ACTIVE";
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

  function StatusBadge({ student }: { student: Student }) {
    const status = getAccountStatus(student);
    const active = status === "ACTIVE";

    return (
      <Badge
        variant="outline"
        className={
          active
            ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400"
        }
      >
        <span
          className={`mr-1.5 size-1.5 rounded-full ${
            active ? "bg-emerald-500" : "bg-amber-500"
          }`}
        />
        {active ? "Active" : "Suspended"}
      </Badge>
    );
  }


export default function StudentsPage() {
  const navigate = useNavigate();

  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Student edit form
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editStatus, setEditStatus] =
    useState<AccountStatus>("ACTIVE");

  // Academic scope assignments for editing
  const [editDepartmentIds, setEditDepartmentIds] = useState<number[]>([]);
  const [editAcademicYearIds, setEditAcademicYearIds] = useState<number[]>([]);
  const [editSectionIds, setEditSectionIds] = useState<number[]>([]);
  const [loadingScope, setLoadingScope] = useState(false);

  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");

  // Student deletion
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Student details dialog
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [viewingDepartments, setViewingDepartments] = useState<
    Array<{ id: number; name: string }>
  >([]);
  const [viewingAcademicYears, setViewingAcademicYears] = useState<
    Array<{ id: number; name: string }>
  >([]);
  const [viewingSections, setViewingSections] = useState<
    Array<{ id: number; name: string }>
  >([]);
  const [loadingStudentDetails, setLoadingStudentDetails] = useState(false);
  const [studentDetailsError, setStudentDetailsError] = useState("");

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await studentsApi.list({
        page,
        limit: PAGE_SIZE,
        search: search || undefined,
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to load students.");
      }

      setStudents(response.data.students);
      setTotal(response.data.pagination.total);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(() => void loadStudents(), 0);
    return () => clearTimeout(timer);
  }, [loadStudents]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  // Load the selected student's saved academic assignments for editing.
  useEffect(() => {
    let active = true;

    const studentId = editingStudent?.id;

    if (typeof studentId !== "number") {
      const timer = setTimeout(() => setLoadingScope(false), 0);

      return () => {
        clearTimeout(timer);
        active = false;
      };
    }

    async function loadStudentScope() {
      setLoadingScope(true);
      setEditError("");

      try {
        const response = await studentsApi.getById(studentId || 0);

        if (!response.success) {
          throw new Error(
            response.message || "Failed to load student assignments.",
          );
        }

        if (!active) return;

        const details = response.data;

        setEditDepartmentIds(
          details.departments.map((department) => department.id),
        );

        setEditAcademicYearIds(
          details.academicYears.map((academicYear) => academicYear.id),
        );

        setEditSectionIds(
          details.sections.map((section) => section.id),
        );
      } catch (err) {
        if (active) {
          setEditError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoadingScope(false);
        }
      }
    }

    const timer = setTimeout(() => void loadStudentScope(), 0);

    return () => {
      clearTimeout(timer);
      active = false;
    };
  }, [editingStudent?.id]);

  // Fetch full student details whenever the details dialog is opened.
  useEffect(() => {
    let active = true;

    const studentId = viewingStudent?.id;

    if (typeof studentId !== "number") {
      const timer = setTimeout(() => {
        setLoadingStudentDetails(false);
        setViewingDepartments([]);
        setViewingAcademicYears([]);
        setViewingSections([]);
        setStudentDetailsError("");
      }, 0);

      return () => {
        clearTimeout(timer);
        active = false;
      };
    }

    async function loadViewingStudentDetails() {
      setLoadingStudentDetails(true);
      setStudentDetailsError("");
      setViewingDepartments([]);
      setViewingAcademicYears([]);
      setViewingSections([]);

      try {
        const response = await studentsApi.getById(studentId || 0);

        if (!response.success) {
          throw new Error(
            response.message || "Failed to load student details.",
          );
        }

        if (!active) return;

        const details = response.data;

        setViewingDepartments(
          details.departments.map((department) => ({
            id: department.id,
            name: department.name,
          })),
        );

        setViewingAcademicYears(
          details.academicYears.map((academicYear) => ({
            id: academicYear.id,
            name: academicYear.name,
          })),
        );

        setViewingSections(
          details.sections.map((section) => ({
            id: section.id,
            name: section.name,
          })),
        );
      } catch (err) {
        if (active) {
          setStudentDetailsError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoadingStudentDetails(false);
        }
      }
    }

    const timer = setTimeout(() => void loadViewingStudentDetails(), 0);

    return () => {
      clearTimeout(timer);
      active = false;
    };
  }, [viewingStudent?.id]);

  const activeCount = useMemo(
    () => students.filter(isActive).length,
    [students],
  );

  const verifiedCount = useMemo(
    () =>
      students.filter((student) =>
        isVerified(student.email_verified),
      ).length,
    [students],
  );

  const filteredStudents = useMemo(
    () =>
      students.filter(
        (student) =>
          statusFilter === "all" ||
          getAccountStatus(student) === statusFilter,
      ),
    [students, statusFilter],
  );

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function openEdit(student: Student) {
    setEditingStudent(student);
    setEditName(student.name);
    setEditEmail(student.email);
    setEditStatus(getAccountStatus(student));

    // Actual assignments are loaded by the effect above.
    setEditDepartmentIds([]);
    setEditAcademicYearIds([]);
    setEditSectionIds([]);
    setEditError("");
  }

  function closeEdit() {
    if (saving) return;

    setEditingStudent(null);
    setEditError("");
  }

  function openStudentDetails(student: Student) {
    setViewingStudent(student);
  }

  function closeStudentDetails() {
    setViewingStudent(null);
  }

  async function handleUpdate() {
    const student = editingStudent;

    if (!student || saving || loadingScope) return;

    const name = editName.trim();
    const email = editEmail.trim();

    if (!name || !email) {
      setEditError("Name and email are required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEditError("Please enter a valid email address.");
      return;
    }

    setSaving(true);
    setEditError("");

    try {
      const response = await studentsApi.update(student.id, {
        name,
        email,
        status: editStatus,
        departmentIds: editDepartmentIds,
        academicYearIds: editAcademicYearIds,
        sectionIds: editSectionIds,
      });

      if (!response.success) {
        throw new Error(
          response.message || "Failed to update student.",
        );
      }

      setEditingStudent(null);
      await loadStudents();
    } catch (err) {
      setEditError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deletingStudent || deleting) return;

    setDeleting(true);

    try {
      const response = await studentsApi.delete(deletingStudent.id);

      if (!response.success) {
        throw new Error(response.message || "Failed to delete student.");
      }

      setDeletingStudent(null);

      if (students.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadStudents();
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setDeletingStudent(null);
    } finally {
      setDeleting(false);
    }
  }

  function StudentActions({ student }: { student: Student }) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={`Actions for ${student.name}`}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={() => openStudentDetails(student)}
          >
            <Eye className="mr-2 size-4" />
            View details
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => openEdit(student)}>
            <Pencil className="mr-2 size-4" />
            Edit student
          </DropdownMenuItem>

          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setDeletingStudent(student)}
          >
            <Trash2 className="mr-2 size-4" />
            Delete student
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }


  function StudentIdentity({ student }: { student: Student }) {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-sm font-semibold text-violet-600 dark:text-violet-400">
          {getInitials(student.name)}
        </div>

        <div className="min-w-0">
          <p className="truncate font-medium">{student.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {student.mub_id}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="flex size-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
              <GraduationCap className="size-5" />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight">Students</h1>
              <p className="text-sm text-muted-foreground">
                Manage student accounts and university records.
              </p>
            </div>
          </div>
        </div>

        <Button
          onClick={() => navigate("/admin/students/import")}
          className="w-full gap-2 sm:w-auto"
        >
          <Upload className="size-4" />
          Import Students
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Total students</p>
              <p className="text-3xl font-bold tracking-tight">
                {loading ? "—" : total.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">
                Student accounts in CampusVote
              </p>
            </div>

            <div className="flex size-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
              <Users className="size-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Active students</p>
              <p className="text-3xl font-bold tracking-tight">
                {loading ? "—" : activeCount.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">
                On this page of results
              </p>
            </div>

            <div className="flex size-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Email verified</p>
              <p className="text-3xl font-bold tracking-tight">
                {loading ? "—" : verifiedCount.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">
                Verified on this page of results
              </p>
            </div>

            <div className="flex size-12 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <ShieldCheck className="size-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Student list */}
      <Card className="overflow-hidden">
        <CardHeader className="gap-4 border-b sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>All students</CardTitle>
            <CardDescription className="mt-1">
              Search and manage student accounts.
            </CardDescription>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search students..."
                className="pl-9 pr-9"
                aria-label="Search students"
              />

              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value ?? "all")}
            >
              <SelectTrigger className="w-full sm:w-36">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        {error && (
          <div className="m-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <div className="min-w-0 flex-1">{error}</div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadStudents()}
            >
              Retry
            </Button>
          </div>
        )}

        {loading && (
          <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-5 animate-spin" />
            Loading students...
          </div>
        )}

        {!loading && (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30 text-left text-xs text-muted-foreground">
                    <th className="px-5 py-3 font-medium">Student</th>
                    <th className="px-5 py-3 font-medium">Email</th>
                    <th className="px-5 py-3 font-medium">Account status</th>
                    <th className="px-5 py-3 font-medium">
                      Email verification
                    </th>
                    <th className="px-5 py-3 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map((student) => (
                    <tr
                      key={student.id}
                      className="border-b last:border-0 transition-colors hover:bg-muted/30"
                    >
                      <td className="px-5 py-4">
                        <StudentIdentity student={student} />
                      </td>

                      <td className="max-w-64 truncate px-5 py-4 text-muted-foreground">
                        {student.email}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge student={student} />
                      </td>

                      <td className="px-5 py-4">
                        {isVerified(student.email_verified) ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="size-3.5" />
                            Verified
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Not verified
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <StudentActions student={student} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 p-3 md:hidden">
              {filteredStudents.map((student) => (
                <div
                  key={student.id}
                  className="space-y-3 rounded-xl border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <StudentIdentity student={student} />
                    <StudentActions student={student} />
                  </div>

                  <div className="space-y-1.5 text-sm">
                    <p className="break-all text-muted-foreground">
                      {student.email}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <StatusBadge student={student} />
                      <Badge variant="outline">
                        {isVerified(student.email_verified)
                          ? "Email verified"
                          : "Email unverified"}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredStudents.length === 0 && (
              <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
                <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-muted">
                  <Users className="size-6 text-muted-foreground" />
                </div>

                <h3 className="font-semibold">No students found</h3>

                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  {search
                    ? "Try a different name, student ID, or email."
                    : "No students match the selected account status."}
                </p>

                {!search && statusFilter === "all" && (
                  <Button
                    className="mt-4 gap-2"
                    onClick={() => navigate("/admin/students/import")}
                  >
                    <Plus className="size-4" />
                    Import students
                  </Button>
                )}
              </div>
            )}

            {total > 0 && (
              <div className="flex flex-col gap-3 border-t px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  Showing{" "}
                  <span className="font-medium text-foreground">
                    {Math.min((page - 1) * PAGE_SIZE + 1, total)}
                  </span>{" "}
                  to{" "}
                  <span className="font-medium text-foreground">
                    {Math.min(page * PAGE_SIZE, total)}
                  </span>{" "}
                  of{" "}
                  <span className="font-medium text-foreground">{total}</span>{" "}
                  students
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    <ChevronLeft className="mr-1 size-4" />
                    Previous
                  </Button>

                  <span className="min-w-16 text-center text-xs text-muted-foreground">
                    Page {page} / {pageCount}
                  </span>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= pageCount || loading}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                    <ChevronRight className="ml-1 size-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Student details dialog */}
      <Dialog
        open={viewingStudent !== null}
        onOpenChange={(open) => {
          if (!open) closeStudentDetails();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Student details</DialogTitle>
            <DialogDescription>
              View the student's identity, academic assignments, and account
              status.
            </DialogDescription>
          </DialogHeader>

          {viewingStudent && (
            <div className="space-y-5 py-2">
              {/* Student identity */}
              <div className="flex items-center gap-4 rounded-xl border bg-muted/30 p-4">
                <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-violet-500/10 text-xl font-bold text-violet-600 dark:text-violet-400">
                  {getInitials(viewingStudent.name)}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-semibold">
                    {viewingStudent.name}
                  </h3>

                  <p className="mt-1 break-all text-sm text-muted-foreground">
                    {viewingStudent.email}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Student ID: {viewingStudent.mub_id}
                  </p>
                </div>
              </div>

              {/* Account information */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold">
                  Account information
                </h4>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border p-3">
                    <p className="mb-2 text-xs text-muted-foreground">
                      Account status
                    </p>
                    <StatusBadge student={viewingStudent} />
                  </div>

                  <div className="rounded-lg border p-3">
                    <p className="mb-2 text-xs text-muted-foreground">
                      Email verification
                    </p>

                    {isVerified(viewingStudent.email_verified) ? (
                      <Badge className="gap-1 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400">
                        <CheckCircle2 className="size-3.5" />
                        Verified
                      </Badge>
                    ) : (
                      <Badge variant="outline">Not verified</Badge>
                    )}
                  </div>
                </div>
              </div>

              {/* Academic assignments */}
              <div className="space-y-3 border-t pt-4">
                <h4 className="text-sm font-semibold">
                  Academic assignments
                </h4>

                {loadingStudentDetails ? (
                  <div className="flex min-h-28 items-center justify-center gap-2 text-sm text-muted-foreground">
                    <LoaderCircle className="size-5 animate-spin" />
                    Loading academic assignments...
                  </div>
                ) : studentDetailsError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                  >
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />

                    <div className="min-w-0 flex-1">
                      <p>{studentDetailsError}</p>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => {
                          if (viewingStudent) {
                            // Re-trigger the detail request by closing and
                            // reopening the selected student's dialog.
                            const student = viewingStudent;
                            setViewingStudent(null);

                            window.setTimeout(() => {
                              setViewingStudent(student);
                            }, 0);
                          }
                        }}
                      >
                        Retry
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-lg border p-3">
                      <p className="mb-2 text-xs text-muted-foreground">
                        Department
                      </p>

                      {viewingDepartments.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {viewingDepartments.map((department) => (
                            <Badge
                              key={department.id}
                              variant="secondary"
                            >
                              {department.name}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No department assigned
                        </p>
                      )}
                    </div>

                    <div className="rounded-lg border p-3">
                      <p className="mb-2 text-xs text-muted-foreground">
                        Academic year
                      </p>

                      {viewingAcademicYears.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {viewingAcademicYears.map((academicYear) => (
                            <Badge
                              key={academicYear.id}
                              variant="secondary"
                            >
                              {academicYear.name}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No academic year assigned
                        </p>
                      )}
                    </div>

                    <div className="rounded-lg border p-3">
                      <p className="mb-2 text-xs text-muted-foreground">
                        Sections
                      </p>

                      {viewingSections.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {viewingSections.map((section) => (
                            <Badge
                              key={section.id}
                              variant="secondary"
                            >
                              {section.name}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No sections assigned
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {getAccountStatus(viewingStudent) === "SUSPENDED" && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-700 dark:text-amber-400">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <p>
                    This account is suspended. Verify that your backend
                    prevents suspended students from logging in and voting.
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={closeStudentDetails}
            >
              Close
            </Button>

            <Button
              type="button"
              disabled={!viewingStudent}
              onClick={() => {
                if (!viewingStudent) return;

                const student = viewingStudent;

                closeStudentDetails();
                openEdit(student);
              }}
            >
              <Pencil className="mr-2 size-4" />
              Edit student
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit student dialog */}
      <Dialog
        open={editingStudent !== null}
        onOpenChange={(open) => {
          if (!open) closeEdit();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit student</DialogTitle>
            <DialogDescription>
              Update the student's account information and academic
              assignments. Student ID cannot be changed here.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            <div className="space-y-2">
              <Label>Student ID</Label>
              <Input value={editingStudent?.mub_id ?? ""} disabled />
            </div>

            <div className="space-y-2">
              <Label htmlFor="student-name">Full name</Label>
              <Input
                id="student-name"
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                maxLength={200}
                autoComplete="name"
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="student-email">Email address</Label>
              <Input
                id="student-email"
                type="email"
                value={editEmail}
                onChange={(event) => setEditEmail(event.target.value)}
                maxLength={255}
                autoComplete="email"
                disabled={saving}
              />
            </div>

            {/* Account status */}
            <div className="space-y-2">
              <Label htmlFor="student-status">Account status</Label>

              <Select
                value={editStatus}
                onValueChange={(value) => {
                  if (value === "ACTIVE" || value === "SUSPENDED") {
                    setEditStatus(value);
                  }
                }}
                disabled={saving}
              >
                <SelectTrigger id="student-status">
                  <SelectValue placeholder="Select account status" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="SUSPENDED">Suspended</SelectItem>
                </SelectContent>
              </Select>

              <p className="text-xs text-muted-foreground">
                Suspended accounts should not be allowed to log in or vote.
              </p>
            </div>

            {/* Academic assignments */}
            <div className="border-t pt-5">
              {loadingScope ? (
                <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-muted-foreground">
                  <LoaderCircle className="size-5 animate-spin" />
                  Loading academic assignments...
                </div>
              ) : (
                <StudentScopeSelector
                  departmentIds={editDepartmentIds}
                  academicYearIds={editAcademicYearIds}
                  sectionIds={editSectionIds}
                  onDepartmentChange={setEditDepartmentIds}
                  onAcademicYearChange={setEditAcademicYearIds}
                  onSectionChange={setEditSectionIds}
                />
              )}
            </div>

            {editError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span className="min-w-0">{editError}</span>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Changes to academic assignments may remove this student's
              existing votes, according to the backend's student-update rules.
              Review the assignments carefully before saving.
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={closeEdit}
            >
              Cancel
            </Button>

            <Button
              type="button"
              disabled={saving || loadingScope}
              onClick={() => void handleUpdate()}
            >
              {saving && (
                <LoaderCircle className="mr-2 size-4 animate-spin" />
              )}
              {saving ? "Saving changes..." : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog
        open={deletingStudent !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletingStudent(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this student?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-semibold text-foreground">
                {deletingStudent?.name}
              </span>{" "}
              ({deletingStudent?.mub_id}) and their account. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
            >
              {deleting && (
                <LoaderCircle className="mr-2 size-4 animate-spin" />
              )}
              Delete student
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}