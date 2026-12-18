import { apiClient } from "./api-client"
import type { ApiResponse } from "./api-types"

export type VotingRoomStatus = "DRAFT" | "UPCOMING" | "PUBLISHED" | "CLOSED"

export interface StudentVotingRoom {
  id: number
  name: string
  description: string | null
  starts_at: string | null
  ends_at: string | null
  status: VotingRoomStatus
  can_vote: boolean
  positions_count?: number
  voted_positions_count?: number
  has_voted?: boolean
}

export interface CandidatePhoto {
  id: number
  photo_path: string
  photo_url: string | null
  sort_order: number
  created_at: string
}

export interface VotingCandidate {
  id: number
  student_user_id: number
  student_name: string
  mub_id: string
  photo_url: string | null
  photos: CandidatePhoto[]
}

export interface VotingPosition {
  id: number
  name: string
  sort_order: number
  has_voted: boolean
  candidates: VotingCandidate[]
}

export interface StudentVotingRoomDetails extends StudentVotingRoom {
  has_voted: boolean
  positions: VotingPosition[]
}

export interface StudentVotingStatus {
  room_id: number
  status: VotingRoomStatus
  can_vote: boolean
  has_voted: boolean
  voted_candidate_ids: number[]
  positions: Array<{
    id: number
    name: string
    sort_order: number
    has_voted: boolean
    candidate_id: number | null
  }>
}

export interface SubmitVoteResult {
  room_id: number
  position_id: number
  candidate_id: number
  has_voted: boolean
}

const options = { authenticated: true }

function unwrap<T>(response: ApiResponse<T>): T {
  if (!response.success) {
    throw new Error(response.message || "The request failed.")
  }

  return response.data
}

export const studentVotingApi = {
  async getRooms(): Promise<StudentVotingRoom[]> {
    const response = await apiClient.get<ApiResponse<StudentVotingRoom[]>>(
      "/api/student-voting/rooms",
      options
    )

    return unwrap(response)
  },

  async getRoom(roomId: number): Promise<StudentVotingRoomDetails> {
    const response = await apiClient.get<ApiResponse<StudentVotingRoomDetails>>(
      `/api/student-voting/rooms/${roomId}`,
      options
    )

    return unwrap(response)
  },

  async getStatus(roomId: number): Promise<StudentVotingStatus> {
    const response = await apiClient.get<ApiResponse<StudentVotingStatus>>(
      `/api/student-voting/rooms/${roomId}/status`,
      options
    )

    return unwrap(response)
  },

  async submitVote(
    roomId: number,
    candidateId: number,
    positionId: number
  ): Promise<SubmitVoteResult> {
    const response = await apiClient.post<ApiResponse<SubmitVoteResult>>(
      `/api/student-voting/rooms/${roomId}/votes`,
      { candidateId, positionId },
      options
    )

    return unwrap(response)
  },
}
