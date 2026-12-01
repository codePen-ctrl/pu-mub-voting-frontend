
import { apiClient } from "@/api/api-client";

export type VotingRoomStatus = "DRAFT" | "UPCOMING" | "PUBLISHED" | "CLOSED";

export interface VotingRoom {
    id: number;
    name: string;
    description: string | null;
    starts_at: string;
    ends_at: string;
    status: VotingRoomStatus;
    created_by: number;
    created_at: string;
    updated_at?: string;
}

export interface VotingRoomPosition {
    id: number;
    room_id: number;
    name: string;
    sort_order: number;
}

export interface VotingRoomDepartment {
    id: number;
    code: string;
    name: string;
}

export interface VotingRoomAcademicYear {
    id: number;
    name: string;
    department_id: number;
}

export interface VotingRoomSection {
    id: number;
    name: string;
    academic_year_id: number;
}

export interface VotingRoomDetails extends VotingRoom {
    scope: {
        departments: VotingRoomDepartment[];
        academicYears: VotingRoomAcademicYear[];
        sections: VotingRoomSection[];
    };
    positions: VotingRoomPosition[];
}

export interface CreateVotingRoomInput {
    name: string;
    description: string | null;
    starts_at: string;
    ends_at: string;
    departmentIds: number[];
    academicYearIds: number[];
    sectionIds: number[];
    positions: string[];
}

interface ApiSuccess<T> {
    success: true;
    message?: string;
    data: T;
}

export const votingRoomsApi = {
    async list(): Promise<VotingRoom[]> {
        const response = await apiClient.get<ApiSuccess<VotingRoom[]>>(
            "/api/voting-rooms",
            { authenticated: true },
        );

        return response.data;
    },

    async get(id: number): Promise<VotingRoomDetails> {
        const response = await apiClient.get<ApiSuccess<VotingRoomDetails>>(
            `/api/voting-rooms/${id}`,
            { authenticated: true },
        );

        return response.data;
    },

    async create(input: CreateVotingRoomInput): Promise<VotingRoomDetails> {
        const response = await apiClient.post<ApiSuccess<VotingRoomDetails>>(
            "/api/voting-rooms",
            {
                ...input,
                name: input.name.trim(),
                description: input.description?.trim() || null,
                departmentIds: [...new Set(input.departmentIds)],
                academicYearIds: [...new Set(input.academicYearIds)],
                sectionIds: [...new Set(input.sectionIds)],
                positions: input.positions
                    .map((position) => position.trim())
                    .filter(Boolean),
            },
            { authenticated: true },
        );

        return response.data;
    },

    async update(
        id: number,
        input: Partial<CreateVotingRoomInput>,
    ): Promise<VotingRoomDetails> {
        const response = await apiClient.patch<ApiSuccess<VotingRoomDetails>>(
            `/api/voting-rooms/${id}`,
            input,
            { authenticated: true },
        );

        return response.data;
    },

    async delete(id: number): Promise<void> {
        await apiClient.delete<ApiSuccess<{ id: number }>>(
            `/api/voting-rooms/${id}`,
            { authenticated: true },
        );
    },

    async publish(id: number): Promise<VotingRoomDetails> {
        const response = await apiClient.post<ApiSuccess<VotingRoomDetails>>(
            `/api/voting-rooms/${id}/publish`,
            {},
            { authenticated: true },
        );

        return response.data;
    },

    
    async unpublish(id: number): Promise<VotingRoomDetails> {
        const response = await apiClient.post<ApiSuccess<VotingRoomDetails>>(
            `/api/voting-rooms/${id}/unpublish`,
            {},
            { authenticated: true },
        );

        return response.data;
    },

};