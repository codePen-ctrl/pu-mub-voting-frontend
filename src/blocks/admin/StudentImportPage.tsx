
import {
  useCallback,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  LoaderCircle,
  Upload,
  UserRoundPlus,
  Users,
  X,
} from "lucide-react";

import {
  studentsApi,
  type ImportedStudentCredential,
  type StudentImportRow,
} from "@/api/students-api";

import StudentScopeSelector from "./StudentScopeSelector";

import {
  parseStudentExcel,
  downloadStudentCredentialsExcel,
  downloadStudentImportTemplate,
  type StudentExcelParseResult,
} from "@/lib/student-excel";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

export default function StudentImportPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState("");
  const [parseResult, setParseResult] =
    useState<StudentExcelParseResult | null>(null);

  const [departmentIds, setDepartmentIds] = useState<number[]>([]);
  const [academicYearIds, setAcademicYearIds] = useState<number[]>([]);
  const [sectionIds, setSectionIds] = useState<number[]>([]);

  const [isDragging, setIsDragging] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);

  const [pageError, setPageError] = useState("");
  const [credentials, setCredentials] =
    useState<ImportedStudentCredential[] | null>(null);

  const processFile = useCallback(async (file: File) => {
    setPageError("");
    setCredentials(null);
    setParseResult(null);
    setFileName(file.name);
    setIsReading(true);

    try {
      const result = await parseStudentExcel(file);
      setParseResult(result);
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setIsReading(false);
    }
  }, []);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (file) void processFile(file);

    // Allow selecting the same file again.
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);

    const file = event.dataTransfer.files?.[0];

    if (file) void processFile(file);
  }

  const students: StudentImportRow[] = parseResult?.students ?? [];
  const errors = parseResult?.errors ?? [];
  const hasFile = Boolean(parseResult);
  const validCount =
    hasFile && errors.length === 0 ? students.length : 0;

  const canImport =
    students.length > 0 &&
    errors.length === 0 &&
    departmentIds.length > 0 &&
    !isReading &&
    !isImporting;

  async function handleImport() {
    if (!canImport) return;

    setPageError("");
    setCredentials(null);
    setIsImporting(true);
    setImportProgress(15);

    try {
      setImportProgress(35);

      const response = await studentsApi.import({
        departmentIds,
        academicYearIds,
        sectionIds,
        students,
      });

      setImportProgress(90);

      if (!response.success) {
        throw new Error(response.message || "Student import failed.");
      }

      setCredentials(response.data);
      setImportProgress(100);
    } catch (error) {
      setPageError(getErrorMessage(error));
      setImportProgress(0);
    } finally {
      setIsImporting(false);
    }
  }

  function resetImport() {
    setFileName("");
    setParseResult(null);
    setCredentials(null);
    setPageError("");
    setImportProgress(0);
    setDepartmentIds([]);
    setAcademicYearIds([]);
    setSectionIds([]);
  }

  function handleDownloadCredentials() {
    if (!credentials?.length) return;

    try {
      downloadStudentCredentialsExcel(credentials);
    } catch (error) {
      setPageError(getErrorMessage(error));
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
              <Button
                  variant="outline"
                  size="icon"
                  className="mt-1 shrink-0"
                  onClick={() => navigate("/admin/students")}
                  aria-label="Back to students"
              >
                  <ArrowLeft className="size-4" />
              </Button>

              <div>
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                      Import Students
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                      Upload student records and assign their academic scope.
                  </p>
              </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                  variant="default"
                  onClick={() => navigate("/admin/students/manual-import")}
                  className="w-full sm:w-auto"
              >
                  <UserRoundPlus className="mr-2 size-4" />
                  Manual Import
              </Button>

              <Button
                  variant="outline"
                  onClick={downloadStudentImportTemplate}
                  className="w-full sm:w-auto"
              >
                  <Download className="mr-2 size-4" />
                  Download template
              </Button>
          </div>
      </div>

      {/* Global error */}
      {pageError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>{pageError}</AlertDescription>
        </Alert>
      )}

      {/* Successful import */}
      {credentials && (
        <Alert className="border-emerald-500/30 bg-emerald-500/5">
          <CheckCircle2 className="size-4 text-emerald-600" />
          <AlertTitle className="text-emerald-600">
            Import completed successfully
          </AlertTitle>
          <AlertDescription className="space-y-4">
            <p>
              {credentials.length} student account
              {credentials.length === 1 ? "" : "s"} created. Download the
              temporary credentials now. They will not be shown again by
              this page.
            </p>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                onClick={handleDownloadCredentials}
                className="w-full sm:w-auto"
              >
                <Download className="mr-2 size-4" />
                Download credentials
              </Button>

              <Button
                variant="outline"
                onClick={() => navigate("/admin/students")}
                className="w-full sm:w-auto"
              >
                View students
              </Button>

              <Button
                variant="ghost"
                onClick={resetImport}
                className="w-full sm:w-auto"
              >
                Import more
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {!credentials && (
        <>
          {/* Step 1: Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="size-5 text-primary" />
                1. Upload Excel file
              </CardTitle>
              <CardDescription>
                Supported formats: XLSX, XLS and CSV. Maximum size: 10 MB.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleFileChange}
              />

              <div
                role="button"
                tabIndex={0}
                aria-label="Upload student spreadsheet"
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={[
                  "flex min-h-52 cursor-pointer flex-col items-center justify-center",
                  "rounded-xl border-2 border-dashed p-6 text-center transition-colors",
                  isDragging
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-primary/60 hover:bg-muted/40",
                ].join(" ")}
              >
                <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10">
                  {isReading ? (
                    <LoaderCircle className="size-7 animate-spin text-primary" />
                  ) : (
                    <FileUp className="size-7 text-primary" />
                  )}
                </div>

                <p className="font-semibold">
                  {isReading
                    ? "Reading spreadsheet..."
                    : "Drag and drop your file here"}
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  or click to browse files
                </p>

                <Badge variant="secondary" className="mt-4">
                  .xlsx · .xls · .csv
                </Badge>
              </div>

              {fileName && (
                <div className="flex items-center gap-3 rounded-lg border p-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <FileSpreadsheet className="size-5 text-primary" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{fileName}</p>
                    <p className="text-xs text-muted-foreground">
                      {isReading
                        ? "Validating spreadsheet..."
                        : `${students.length} parsed student records`}
                    </p>
                  </div>

                  {!isReading && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setFileName("");
                        setParseResult(null);
                        setPageError("");
                      }}
                      aria-label="Remove file"
                    >
                      <X className="size-4" />
                    </Button>
                  )}
                </div>
              )}

              <div className="rounded-lg bg-muted/50 p-4">
                <p className="text-sm font-medium">Required columns</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge variant="outline">id</Badge>
                  <Badge variant="outline">name</Badge>
                  <Badge variant="outline">email</Badge>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  The Excel id is the student’s MUB-ID, not the internal
                  database user ID.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Step 2: API-driven academic scope */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-5 text-primary" />
                2. Assign academic scope
              </CardTitle>
              <CardDescription>
                Select departments, academic years, and sections by name.
                Your selections apply to every student in this import.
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

          {/* Step 3: Preview */}
          <Card>
            <CardHeader>
              <CardTitle>3. Review students</CardTitle>
              <CardDescription>
                Resolve every spreadsheet validation error before importing.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border p-4">
                  <p className="text-sm text-muted-foreground">Parsed rows</p>
                  <p className="mt-1 text-2xl font-bold">
                    {students.length}
                  </p>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="text-sm text-muted-foreground">
                    Ready to import
                  </p>
                  <p className="mt-1 text-2xl font-bold text-emerald-600">
                    {validCount}
                  </p>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="text-sm text-muted-foreground">
                    Validation errors
                  </p>
                  <p
                    className={`mt-1 text-2xl font-bold ${
                      errors.length ? "text-destructive" : ""
                    }`}
                  >
                    {errors.length}
                  </p>
                </div>
              </div>

              {!hasFile && (
                <div className="flex min-h-32 flex-col items-center justify-center rounded-xl border border-dashed text-center">
                  <Upload className="mb-2 size-6 text-muted-foreground" />
                  <p className="text-sm font-medium">
                    No spreadsheet selected
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Upload a file to preview student records.
                  </p>
                </div>
              )}

              {errors.length > 0 && (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" />
                  <AlertTitle>
                    Fix {errors.length} validation error
                    {errors.length === 1 ? "" : "s"}
                  </AlertTitle>
                  <AlertDescription>
                    <ul className="mt-2 max-h-48 list-inside list-disc space-y-1 overflow-y-auto text-sm">
                      {errors.map((error, index) => (
                        <li key={`${index}-${error}`}>{error}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {students.length > 0 && (
                <div className="overflow-hidden rounded-xl border">
                  <div className="flex items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
                    <p className="text-sm font-medium">Student preview</p>
                    <Badge variant="secondary">
                      {students.length} records
                    </Badge>
                  </div>

                  <div className="max-h-96 overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>MUB-ID</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                        </TableRow>
                      </TableHeader>

                      <TableBody>
                        {students.map((student, index) => (
                          <TableRow key={`${student.id}-${index}`}>
                            <TableCell className="whitespace-nowrap font-medium">
                              {student.id}
                            </TableCell>
                            <TableCell className="min-w-32">
                              {student.name}
                            </TableCell>
                            <TableCell className="min-w-48">
                              {student.email}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {isImporting && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Importing student accounts...
                    </span>
                    <span>{importProgress}%</span>
                  </div>
                  <Progress value={importProgress} />
                  <p className="text-xs text-muted-foreground">
                    Please keep this page open until the request completes.
                  </p>
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-between">
                <Button
                  variant="outline"
                  onClick={resetImport}
                  disabled={isImporting}
                >
                  Reset
                </Button>

                <Button
                  onClick={handleImport}
                  disabled={!canImport}
                  className="w-full sm:w-auto"
                >
                  {isImporting ? (
                    <>
                      <LoaderCircle className="mr-2 size-4 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 size-4" />
                      Import {students.length} students
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}