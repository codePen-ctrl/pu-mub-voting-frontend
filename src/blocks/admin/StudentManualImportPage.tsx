
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    CheckCircle2,
    Clipboard,
    LoaderCircle,
    UserRoundPlus,
    Download
} from "lucide-react";

import * as XLSX from "xlsx";

import {
    studentsApi,
    type ImportedStudentCredential,
} from "@/api/students-api";
import StudentScopeSelector from "./StudentScopeSelector";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Separator } from "@/components/ui/separator";

interface StudentForm {
    id: string;
    name: string;
    email: string;
}

const INITIAL_FORM: StudentForm = {
    id: "",
    name: "",
    email: "",
};

export default function StudentManualImportPage() {
    const navigate = useNavigate();

    const [form, setForm] = useState<StudentForm>(INITIAL_FORM);
    const [departmentIds, setDepartmentIds] = useState<number[]>([]);
    const [academicYearIds, setAcademicYearIds] = useState<number[]>([]);
    const [sectionIds, setSectionIds] = useState<number[]>([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [credential, setCredential] =
        useState<ImportedStudentCredential | null>(null);
    const [copied, setCopied] = useState(false);

    function updateField(field: keyof StudentForm, value: string) {
        setForm((current) => ({
            ...current,
            [field]: value,
        }));

        setError(null);
        setCredential(null);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);
        setCredential(null);
        setCopied(false);

        const studentId = form.id.trim();
        const name = form.name.trim();
        const email = form.email.trim();

        if (!studentId || !name || !email) {
            setError("Please complete the MUB-ID, name, and email fields.");
            return;
        }

        if (departmentIds.length === 0) {
            setError("Select at least one department.");
            return;
        }

        setLoading(true);

        try {
            const response = await studentsApi.import({
                departmentIds,
                academicYearIds,
                sectionIds,
                students: [
                    {
                        id: studentId,
                        name,
                        email,
                    },
                ],
            });

            if (!response.success) {
                throw new Error(
                    response.message || "Failed to create the student account.",
                );
            }

            const createdStudent = response.data?.[0];

            if (!createdStudent) {
                throw new Error(
                    "The server did not return student credentials. Check the import endpoint response.",
                );
            }

            setCredential(createdStudent);
            setForm(INITIAL_FORM);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong while creating the student.",
            );
        } finally {
            setLoading(false);
        }
    }

    
    async function copyCredentials() {
        if (!credential) return;

        const text = [
            `MUB-ID: ${credential.id}`,
            `Name: ${credential.name}`,
            `Email: ${credential.email}`,
            `Temporary password: ${credential.temp_password}`,
        ].join("\n");

        try {
            if (navigator.clipboard?.writeText && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                setCopied(true);
                setError(null);
                return;
            }

            throw new Error("Clipboard API unavailable");
        } catch {
            // Fallback for browsers where the Clipboard API is unavailable.
            const textArea = document.createElement("textarea");
            textArea.value = text;
            textArea.setAttribute("readonly", "");
            textArea.style.position = "fixed";
            textArea.style.left = "-9999px";

            document.body.appendChild(textArea);
            textArea.select();

            const success = document.execCommand("copy");
            document.body.removeChild(textArea);

            if (success) {
                setCopied(true);
                setError(null);
            } else {
                setError(
                    "Automatic copying failed. Please select and copy the credentials manually.",
                );
            }
        }
    }

    function downloadStudentExcel() {
        if (!credential) return;

        const studentData = [
            {
                "MUB-ID": credential.id,
                "Full Name": credential.name,
                Email: credential.email,
                "Department IDs": departmentIds.join(", "),
                "Academic Year IDs": academicYearIds.join(", "),
                "Section IDs": sectionIds.join(", "),
            },
        ];

        const worksheet = XLSX.utils.json_to_sheet(studentData);

        worksheet["!cols"] = [
            { wch: 18 },
            { wch: 28 },
            { wch: 32 },
            { wch: 22 },
            { wch: 24 },
            { wch: 20 },
        ];

        const workbook = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            "Student Details",
        );

        const safeStudentId = credential.id.replace(
            /[^a-zA-Z0-9_-]/g,
            "_",
        );

        XLSX.writeFile(
            workbook,
            `student_${safeStudentId}.xlsx`,
        );
    }

    return (
        <div className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-6">
            <div className="flex items-start gap-3">
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="shrink-0"
                    onClick={() => navigate("/admin/students")}
                    aria-label="Back to students"
                >
                    <ArrowLeft className="h-4 w-4" />
                </Button>

                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <UserRoundPlus className="h-5 w-5 text-primary" />
                        <h1 className="text-2xl font-bold tracking-tight">
                            Manual Student Import
                        </h1>
                    </div>

                    <p className="mt-1 text-sm text-muted-foreground">
                        Create one student account without uploading an Excel
                        file.
                    </p>
                </div>
            </div>

            {error && (
                <Alert variant="destructive">
                    <AlertTitle>Unable to create student</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {credential && (
                <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertTitle>Student account created</AlertTitle>
                    <AlertDescription>
                        The student was created successfully. Save the
                        temporary credentials before leaving this page.
                    </AlertDescription>
                </Alert>
            )}

            {credential && (
                <Card className="border-primary/30">
                    <CardHeader>
                        <CardTitle>Student credentials</CardTitle>
                        <CardDescription>
                            The temporary password is shown here only from
                            the response returned by the server. Share it
                            securely with the student.
                        </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label>MUB-ID</Label>
                                <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm font-medium">
                                    {credential.id}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <Label>Name</Label>
                                <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
                                    {credential.name}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <Label>Email</Label>
                                <div className="break-all rounded-md border bg-muted/40 px-3 py-2 text-sm">
                                    {credential.email}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <Label>Temporary password</Label>
                                <div className="break-all rounded-md border bg-muted/40 px-3 py-2 font-mono text-sm">
                                    {credential.temp_password}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row">
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full sm:w-auto"
                                onClick={() => void copyCredentials()}
                            >
                                <Clipboard className="mr-2 h-4 w-4" />
                                {copied ? "Credentials copied" : "Copy credentials"}
                            </Button>

                            <Button
                                type="button"
                                className="w-full sm:w-auto"
                                onClick={downloadStudentExcel}
                            >
                                <Download className="mr-2 h-4 w-4" />
                                Download Excel
                            </Button>
                        </div>

                        <p className="text-xs text-muted-foreground">
                            Store or deliver these credentials securely.
                        </p>
                    </CardContent>
                </Card>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Student information</CardTitle>
                        <CardDescription>
                            Enter the student's details. MUB-ID is the
                            university student identifier, not the internal
                            database user ID.
                        </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-5">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="student-mub-id">
                                    MUB-ID <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="student-mub-id"
                                    name="id"
                                    placeholder="e.g. MUB001"
                                    value={form.id}
                                    onChange={(event) =>
                                        updateField("id", event.target.value)
                                    }
                                    disabled={loading}
                                    autoComplete="off"
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="student-name">
                                    Full name <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="student-name"
                                    name="name"
                                    placeholder="Enter student's full name"
                                    value={form.name}
                                    onChange={(event) =>
                                        updateField("name", event.target.value)
                                    }
                                    disabled={loading}
                                    autoComplete="name"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="student-email">
                                Email address <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="student-email"
                                name="email"
                                type="email"
                                placeholder="student@example.com"
                                value={form.email}
                                onChange={(event) =>
                                    updateField("email", event.target.value)
                                }
                                disabled={loading}
                                autoComplete="email"
                                required
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Academic scope</CardTitle>
                        <CardDescription>
                            Select where this student belongs. Departments
                            are required; academic years and sections are
                            optional.
                        </CardDescription>
                    </CardHeader>

                    <CardContent>
                        <StudentScopeSelector
                            departmentIds={departmentIds}
                            academicYearIds={academicYearIds}
                            sectionIds={sectionIds}
                            onDepartmentChange={setDepartmentIds}
                            onAcademicYearChange={setAcademicYearIds}
                            onSectionChange={setSectionIds}
                        />
                    </CardContent>
                </Card>

                <Separator />

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={loading}
                        onClick={() => navigate("/admin/students")}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        disabled={loading || departmentIds.length === 0}
                    >
                        {loading ? (
                            <>
                                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                                Creating student...
                            </>
                        ) : (
                            <>
                                <UserRoundPlus className="mr-2 h-4 w-4" />
                                Create student account
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </div>
    );
}