
import * as XLSX from "xlsx";

import type {
  ImportedStudentCredential,
  StudentImportRow,
} from "@/api/students-api";

export interface StudentExcelParseResult {
  students: StudentImportRow[];
  errors: string[];
}

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
}

function normalizeCell(value: unknown): string {
  return String(value ?? "").trim();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Reads the first worksheet.
 *
 * Required columns:
 * id | name | email
 *
 * The id column is the student's MUB-ID, not users.id.
 */
export async function parseStudentExcel(
  file: File,
): Promise<StudentExcelParseResult> {
  const errors: string[] = [];

  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
    return {
      students: [],
      errors: ["Choose an .xlsx, .xls, or .csv file."],
    };
  }

  if (file.size === 0) {
    return {
      students: [],
      errors: ["The selected file is empty."],
    };
  }

  if (file.size > 10 * 1024 * 1024) {
    return {
      students: [],
      errors: ["The file must be 10 MB or smaller."],
    };
  }

  let workbook: XLSX.WorkBook;

  try {
    const buffer = await file.arrayBuffer();

    workbook = XLSX.read(buffer, {
      type: "array",
      cellDates: false,
      cellFormula: false,
      cellHTML: false,
      sheetRows: 502,
    });
  } catch {
    return {
      students: [],
      errors: ["Unable to read this file. Please check its format."],
    };
  }

  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    return {
      students: [],
      errors: ["The workbook contains no worksheets."],
    };
  }

  const sheet = workbook.Sheets[firstSheetName];

  if (!sheet) {
    return {
      students: [],
      errors: ["Unable to read the first worksheet."],
    };
  }

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    raw: false,
    blankrows: false,
  });

  if (sheet["!fullref"] && sheet["!fullref"] !== sheet["!ref"]) {
    return { students: [], errors: ["A single import can contain at most 500 spreadsheet rows. Split the file and try again."] };
  }

  if (rows.length < 2) {
    return {
      students: [],
      errors: ["The worksheet needs a header row and at least one student."],
    };
  }

  const headers = (rows[0] ?? []).map(normalizeHeader);

  const idIndex = headers.indexOf("id");
  const nameIndex = headers.indexOf("name");
  const emailIndex = headers.indexOf("email");

  if (idIndex < 0 || nameIndex < 0 || emailIndex < 0) {
    return {
      students: [],
      errors: [
        "Required columns are id, name, and email. Column order does not matter.",
      ],
    };
  }

  const students: StudentImportRow[] = [];
  const seenIds = new Set<string>();
  const seenEmails = new Set<string>();

  for (let index = 1; index < rows.length; index++) {
    const row = rows[index] ?? [];

    const id = normalizeCell(row[idIndex]);
    const name = normalizeCell(row[nameIndex]);
    const email = normalizeCell(row[emailIndex]).toLowerCase();

    // Ignore completely empty rows.
    if (!id && !name && !email) {
      continue;
    }

    const spreadsheetRow = index + 1;

    if (!id || !name || !email) {
      errors.push(
        `Row ${spreadsheetRow}: ID, name, and email are all required.`,
      );
      continue;
    }

    if (id.length > 100) {
      errors.push(`Row ${spreadsheetRow}: ID is too long.`);
      continue;
    }

    if (name.length > 200) {
      errors.push(`Row ${spreadsheetRow}: Name is too long.`);
      continue;
    }

    if (email.length > 255 || !isValidEmail(email)) {
      errors.push(`Row ${spreadsheetRow}: Invalid email address.`);
      continue;
    }

    const normalizedId = id.toLowerCase();

    if (seenIds.has(normalizedId)) {
      errors.push(`Row ${spreadsheetRow}: Duplicate student ID "${id}".`);
      continue;
    }

    if (seenEmails.has(email)) {
      errors.push(
        `Row ${spreadsheetRow}: Duplicate email address "${email}".`,
      );
      continue;
    }

    seenIds.add(normalizedId);
    seenEmails.add(email);

    students.push({ id, name, email });
  }

  if (students.length === 0 && errors.length === 0) {
    errors.push("No student records were found.");
  }

  if (students.length > 500) {
    errors.push("A single import can contain at most 500 students.");
    return { students: [], errors };
  }

  return { students, errors };
}

/**
 * Creates an Excel file containing temporary credentials.
 *
 * Only call this with credentials returned by the import API.
 */
export function downloadStudentCredentialsExcel(
  credentials: ImportedStudentCredential[],
): void {
  if (credentials.length === 0) {
    throw new Error("There are no student credentials to export.");
  }

  const worksheet = XLSX.utils.json_to_sheet(
    credentials.map((student) => ({
      id: student.id,
      name: student.name,
      email: student.email,
      temp_password: student.temp_password,
    })),
    {
      header: ["id", "name", "email", "temp_password"],
    },
  );

  worksheet["!cols"] = [
    { wch: 18 },
    { wch: 28 },
    { wch: 36 },
    { wch: 24 },
  ];

  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "Student Credentials",
  );

  XLSX.writeFile(
    workbook,
    `campusvote-student-credentials-${new Date()
      .toISOString()
      .slice(0, 10)}.xlsx`,
  );
}

/**
 * Creates a blank template for the admin to fill in.
 */
export function downloadStudentImportTemplate(): void {
  const worksheet = XLSX.utils.aoa_to_sheet([
    ["id", "name", "email"],
    ["MUB001", "Mg Mg", "mg@example.com"],
    ["MUB002", "Aye Aye", "aye@example.com"],
  ]);

  worksheet["!cols"] = [
    { wch: 18 },
    { wch: 28 },
    { wch: 36 },
  ];

  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "Students",
  );

  XLSX.writeFile(workbook, "campusvote-student-import-template.xlsx");
}
