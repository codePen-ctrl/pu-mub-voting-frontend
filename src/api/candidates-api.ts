
import { apiClient } from "./api-client";
import type { ApiResponse } from "./api-types";

export interface CandidatePosition {
    id: number;
    name: string;
    sort_order: number;
}

export interface CandidatePhoto {
    id: number;
    candidate_id: number;
    photo_path: string;
    photo_url: string | null;
    sort_order: number;
    created_at: string;
}

export interface Candidate {
    id: number;
    room_id: number;
    room_name: string;
    room_status: string;
    student_user_id: number;
    mub_id: string;
    student_name: string;
    email: string;

    // Legacy single-photo fields retained for compatibility.
    photo_path: string | null;
    photo_url: string | null;

    // All photos belonging to this candidate.
    photos: CandidatePhoto[];

    created_at: string;
    updated_at: string;
    positions: CandidatePosition[];
}

export interface CreateCandidateInput {
    roomId: number;
    studentUserId: number;
    positionIds: number[];
}

export interface UpdateCandidateInput {
    studentUserId?: number;
    positionIds?: number[];
}

export interface CandidateQuery {
    roomId?: number;
    search?: string;
}

const BASE = "/api/candidates";

export const candidatesApi = {
    list(query: CandidateQuery = {}) {
        const params = new URLSearchParams();

        if (query.roomId !== undefined) {
            params.set("roomId", String(query.roomId));
        }

        if (query.search?.trim()) {
            params.set("search", query.search.trim());
        }

        const suffix = params.size
            ? `?${params.toString()}`
            : "";

        return apiClient.get<ApiResponse<Candidate[]>>(
            `${BASE}${suffix}`,
            { authenticated: true },
        );
    },

    getById(id: number) {
        return apiClient.get<ApiResponse<Candidate>>(
            `${BASE}/${id}`,
            { authenticated: true },
        );
    },

    create(input: CreateCandidateInput) {
        return apiClient.post<ApiResponse<Candidate>>(
            BASE,
            input,
            { authenticated: true },
        );
    },

    update(id: number, input: UpdateCandidateInput) {
        return apiClient.patch<ApiResponse<Candidate>>(
            `${BASE}/${id}`,
            input,
            { authenticated: true },
        );
    },

    uploadPhotos(id: number, files: File[]) {
        const formData = new FormData();

        for (const file of files) {
            formData.append("photos", file);
        }

        return apiClient.post<ApiResponse<Candidate>>(
            `${BASE}/${id}/photos`,
            formData,
            { authenticated: true },
        );
    },

    deletePhoto(id: number, photoId: number) {
        return apiClient.delete<ApiResponse<Candidate>>(
            `${BASE}/${id}/photos/${photoId}`,
            { authenticated: true },
        );
    },

    delete(id: number) {
        return apiClient.delete<ApiResponse<{ id: number }>>(
            `${BASE}/${id}`,
            { authenticated: true },
        );
    },
};