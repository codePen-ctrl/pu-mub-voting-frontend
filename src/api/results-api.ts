import { apiClient } from "@/api/api-client";
import type { ApiResponse } from "@/api/api-types";

export interface ResultsRoom {
  id: number;
  name: string;
  description: string | null;
  starts_at: string | null;
  ends_at: string | null;
  status: string;
  results_published: boolean;
  created_at: string;
}

export interface ResultsCandidate {
  id: number;
  student_user_id: number;
  student_name: string;
  mub_id: string;
  photo_url: string | null;
  vote_count: number;
  percentage: number;
  is_winner: boolean;
}

export interface ResultsPosition {
  id: number;
  name: string;
  sort_order: number;
  total_votes: number;
  candidates: ResultsCandidate[];
  winners: Array<Omit<ResultsCandidate, "is_winner">>;
}

export interface ElectionResults {
  room: ResultsRoom;
  total_votes: number;
  positions: ResultsPosition[];
}

interface PublicationResult {
  room_id: number;
  results_published: boolean;
}

function unwrap<T>(response: ApiResponse<T>): T {
  if (!response.success) {
    throw new Error(response.message || "The request failed.");
  }

  return response.data;
}

const auth = { authenticated: true };

export const resultsApi = {
  async getStudentResults(): Promise<ElectionResults[]> {
    return unwrap(
      await apiClient.get<ApiResponse<ElectionResults[]>>(
        "/api/student/results",
        auth,
      ),
    );
  },

  async getStudentRoomResults(
    roomId: number,
  ): Promise<ElectionResults> {
    return unwrap(
      await apiClient.get<ApiResponse<ElectionResults>>(
        `/api/student/results/${roomId}`,
        auth,
      ),
    );
  },

  async getAdminResults(): Promise<ElectionResults[]> {
    return unwrap(
      await apiClient.get<ApiResponse<ElectionResults[]>>(
        "/api/admin/results",
        auth,
      ),
    );
  },

  async getAdminRoomResults(
    roomId: number,
  ): Promise<ElectionResults> {
    return unwrap(
      await apiClient.get<ApiResponse<ElectionResults>>(
        `/api/admin/results/${roomId}`,
        auth,
      ),
    );
  },

  async publish(roomId: number): Promise<PublicationResult> {
    return unwrap(
      await apiClient.post<ApiResponse<PublicationResult>>(
        `/api/admin/results/${roomId}/publish`,
        {},
        auth,
      ),
    );
  },

  async unpublish(roomId: number): Promise<PublicationResult> {
    return unwrap(
      await apiClient.post<ApiResponse<PublicationResult>>(
        `/api/admin/results/${roomId}/unpublish`,
        {},
        auth,
      ),
    );
  },
};