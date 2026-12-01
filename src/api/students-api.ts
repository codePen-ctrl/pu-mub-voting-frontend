
import { apiClient } from "./api-client";
import type { ApiResponse } from "./api-types";

const STUDENTS_BASE = "/api/students";

export interface StudentImportRow {
  /** MUB-ID from Excel, not the internal database ID. */
  id: string;
  name: string;
  email: string;
}

export interface BulkImportStudentsInput {
  departmentIds: number[];
  academicYearIds?: number[];
  sectionIds?: number[];
  students: StudentImportRow[];
}

export interface ImportedStudentCredential {
  id: string;
  name: string;
  email: string;
  temp_password: string;
}

export interface Student {
  /** Internal users.id */
  id: number;
  /** Student's MUB-ID */
  mub_id: string;
  name: string;
  email: string;
  status: string;
  email_verified: boolean | number;
  must_change_password: boolean | number;
  created_at: string;
}

export interface StudentDepartment {
  id: number;
  code: string;
  name: string;
}

export interface StudentAcademicYear {
  id: number;
  name: string;
  department_id: number;
}

export interface StudentSection {
  id: number;
  name: string;
  academic_year_id: number;
}

export interface StudentDetails extends Student {
  departments: StudentDepartment[];
  academicYears: StudentAcademicYear[];
  sections: StudentSection[];
}

export interface StudentListData {
  students: Student[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface StudentQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export interface UpdateStudentInput {
  name?: string;
  email?: string;
  status?: "ACTIVE" | "SUSPENDED";
  departmentIds?: number[];
  academicYearIds?: number[];
  sectionIds?: number[];
}


export const studentsApi = {
  import(input: BulkImportStudentsInput) {
    return apiClient.post<ApiResponse<ImportedStudentCredential[]>>(
      `${STUDENTS_BASE}/import`,
      input,
      { authenticated: true },
    );
  },

  list(query: StudentQuery = {}) {
    const params = new URLSearchParams();

    if (query.page !== undefined) {
      params.set("page", String(query.page));
    }

    if (query.limit !== undefined) {
      params.set("limit", String(query.limit));
    }

    if (query.search?.trim()) {
      params.set("search", query.search.trim());
    }

    const suffix = params.size ? `?${params.toString()}` : "";

    return apiClient.get<ApiResponse<StudentListData>>(
      `${STUDENTS_BASE}${suffix}`,
      { authenticated: true },
    );
  },

  getById(id: number) {
    return apiClient.get<ApiResponse<StudentDetails>>(
      `${STUDENTS_BASE}/${id}`,
      { authenticated: true },
    );
  },

  update(id: number, input: UpdateStudentInput) {
    return apiClient.patch<ApiResponse<{ id: number }>>(
      `${STUDENTS_BASE}/${id}`,
      input,
      { authenticated: true },
    );
  },

  delete(id: number) {
    return apiClient.delete<ApiResponse<{ id: number }>>(
      `${STUDENTS_BASE}/${id}`,
      { authenticated: true },
    );
  },
};