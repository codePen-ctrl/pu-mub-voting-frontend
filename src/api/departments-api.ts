
import { apiClient } from "@/api/api-client";

export interface Department {
    id: number;
    code: string;
    name: string;
    created_at: string;
}

export interface DepartmentInput {
    code: string;
    name: string;
}

interface DepartmentListResponse {
    success: true;
    message?: string;
    data: Department[];
}

interface DepartmentResponse {
    success: true;
    message?: string;
    data: Department;
}

interface DepartmentDeleteResponse {
    success: true;
    message?: string;
    data: {
        id: number;
    };
}

function buildSearchQuery(search: string): string {
    const query = new URLSearchParams();
    const trimmedSearch = search.trim();

    if (trimmedSearch) {
        query.set("search", trimmedSearch);
    }

    const queryString = query.toString();

    return queryString ? `?${queryString}` : "";
}

export const departmentsApi = {
    async list(search = ""): Promise<Department[]> {
        const response = await apiClient.get<DepartmentListResponse>(
            `/api/departments${buildSearchQuery(search)}`,
            { authenticated: true },
        );

        return response.data;
    },

    async get(id: number): Promise<Department> {
        const response = await apiClient.get<DepartmentResponse>(
            `/api/departments/${id}`,
            { authenticated: true },
        );

        return response.data;
    },

    async create(input: DepartmentInput): Promise<Department> {
        const response = await apiClient.post<DepartmentResponse>(
            "/api/departments",
            {
                code: input.code.trim(),
                name: input.name.trim(),
            },
            { authenticated: true },
        );

        return response.data;
    },

    async update(
        id: number,
        input: Partial<DepartmentInput>,
    ): Promise<Department> {
        const payload: Partial<DepartmentInput> = {};

        if (input.code !== undefined) {
            payload.code = input.code.trim();
        }

        if (input.name !== undefined) {
            payload.name = input.name.trim();
        }

        const response = await apiClient.patch<DepartmentResponse>(
            `/api/departments/${id}`,
            payload,
            { authenticated: true },
        );

        return response.data;
    },

    async delete(id: number): Promise<void> {
        await apiClient.delete<DepartmentDeleteResponse>(
            `/api/departments/${id}`,
            { authenticated: true },
        );
    },
};
