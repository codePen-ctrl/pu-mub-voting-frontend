
import { apiClient } from "@/api/api-client";

export interface AcademicYearDepartment {
    id: number;
    code: string;
    name: string;
}

export interface AcademicYear {
    id: number;
    department_id: number;
    name: string;
    created_at: string;
    department?: AcademicYearDepartment | null;
}

export interface AcademicYearInput {
    department_id: number;
    name: string;
}

interface ListResponse {
    success: true;
    message?: string;
    data: AcademicYear[];
}

interface ItemResponse {
    success: true;
    message?: string;
    data: AcademicYear;
}

interface DeleteResponse {
    success: true;
    message?: string;
    data: { id: number };
}

interface DepartmentListResponse {
    success: true;
    message?: string;
    data: AcademicYearDepartment[];
}

function buildQuery(search: string, departmentId?: number | null) {
    const query = new URLSearchParams();

    if (search.trim()) {
        query.set("search", search.trim());
    }

    if (departmentId != null) {
        query.set("department_id", String(departmentId));
    }

    const value = query.toString();

    return value ? `?${value}` : "";
}

export const academicYearsApi = {
    async list(
        search = "",
        departmentId?: number | null,
    ): Promise<AcademicYear[]> {
        const response = await apiClient.get<ListResponse>(
            `/api/academic-years${buildQuery(search, departmentId)}`,
            { authenticated: true },
        );

        return response.data;
    },

    async get(id: number): Promise<AcademicYear> {
        const response = await apiClient.get<ItemResponse>(
            `/api/academic-years/${id}`,
            { authenticated: true },
        );

        return response.data;
    },

    async create(input: AcademicYearInput): Promise<AcademicYear> {
        const response = await apiClient.post<ItemResponse>(
            "/api/academic-years",
            {
                department_id: input.department_id,
                name: input.name.trim(),
            },
            { authenticated: true },
        );

        return response.data;
    },

    async update(
        id: number,
        input: Partial<AcademicYearInput>,
    ): Promise<AcademicYear> {
        const payload: Partial<AcademicYearInput> = {};

        if (input.department_id !== undefined) {
            payload.department_id = input.department_id;
        }

        if (input.name !== undefined) {
            payload.name = input.name.trim();
        }

        const response = await apiClient.patch<ItemResponse>(
            `/api/academic-years/${id}`,
            payload,
            { authenticated: true },
        );

        return response.data;
    },

    async delete(id: number): Promise<void> {
        await apiClient.delete<DeleteResponse>(
            `/api/academic-years/${id}`,
            { authenticated: true },
        );
    },

    async listDepartments(): Promise<AcademicYearDepartment[]> {
        const response = await apiClient.get<DepartmentListResponse>(
            "/api/departments",
            { authenticated: true },
        );

        return response.data;
    },
};