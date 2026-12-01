
import { apiClient } from "@/api/api-client";
import type { AcademicYear } from "@/api/academic-years-api";

export interface Section {
    id: number;
    academic_year_id: number;
    name: string;
    created_at: string;
    academic_year?: AcademicYear | null;
}

export interface SectionInput {
    academic_year_id: number;
    name: string;
}

interface SectionListResponse {
    success: true;
    message?: string;
    data: Section[];
}

interface SectionResponse {
    success: true;
    message?: string;
    data: Section;
}

interface SectionDeleteResponse {
    success: true;
    message?: string;
    data: { id: number };
}

function buildQuery(
    search: string,
    academicYearId?: number | null,
): string {
    const query = new URLSearchParams();

    if (search.trim()) {
        query.set("search", search.trim());
    }

    if (academicYearId != null) {
        query.set("academic_year_id", String(academicYearId));
    }

    const value = query.toString();
    return value ? `?${value}` : "";
}

export const sectionsApi = {
    async list(
        search = "",
        academicYearId?: number | null,
    ): Promise<Section[]> {
        const response = await apiClient.get<SectionListResponse>(
            `/api/sections${buildQuery(search, academicYearId)}`,
            { authenticated: true },
        );

        return response.data;
    },

    async get(id: number): Promise<Section> {
        const response = await apiClient.get<SectionResponse>(
            `/api/sections/${id}`,
            { authenticated: true },
        );

        return response.data;
    },

    async create(input: SectionInput): Promise<Section> {
        const response = await apiClient.post<SectionResponse>(
            "/api/sections",
            {
                academic_year_id: input.academic_year_id,
                name: input.name.trim(),
            },
            { authenticated: true },
        );

        return response.data;
    },

    async update(
        id: number,
        input: Partial<SectionInput>,
    ): Promise<Section> {
        const payload: Partial<SectionInput> = {};

        if (input.academic_year_id !== undefined) {
            payload.academic_year_id = input.academic_year_id;
        }

        if (input.name !== undefined) {
            payload.name = input.name.trim();
        }

        const response = await apiClient.patch<SectionResponse>(
            `/api/sections/${id}`,
            payload,
            { authenticated: true },
        );

        return response.data;
    },

    async delete(id: number): Promise<void> {
        await apiClient.delete<SectionDeleteResponse>(
            `/api/sections/${id}`,
            { authenticated: true },
        );
    },
};