import { apiClient } from "./api-client"

interface ApiEnvelope<T> {
  success: true
  message?: string
  reason?: string
  data: T
}

export interface AdminDashboardStats {
  totalStudents: number
  totalVotingRooms: number
  totalCandidates: number
  totalAdmins: number
}

export interface AdminCreationCode {
  code: string
  expiresAt: string
  expiresInSeconds: number
}

export interface NearTimeoutRoom {
  id: number
  name: string
  description: string | null
  starts_at: string | null
  ends_at: string | null
  status: string
}

export interface RecentActivity {
  type: string
  id: number
  title: string
  entityId: number
  createdAt: string | Date
}

interface NearTimeoutRoomsResponse {
  thresholdHours: number
  rooms: NearTimeoutRoom[]
}

interface RecentActivityResponse {
  activities: RecentActivity[]
  source: string
}

const ADMIN_API = "/api/admin"

export const adminDashboardApi = {
  async getStats(): Promise<AdminDashboardStats> {
    const response = await apiClient.get<ApiEnvelope<AdminDashboardStats>>(
      `${ADMIN_API}/dashboard`,
      {
        authenticated: true,
      }
    )

    return response.data
  },

  async getCreationCode(): Promise<AdminCreationCode> {
    const response = await apiClient.get<ApiEnvelope<AdminCreationCode>>(
      `${ADMIN_API}/creation-code`,
      {
        authenticated: true,
      }
    )

    return response.data
  },

  async getNearTimeoutRooms(): Promise<NearTimeoutRoomsResponse> {
    const response = await apiClient.get<ApiEnvelope<NearTimeoutRoomsResponse>>(
      `${ADMIN_API}/dashboard/near-timeout-rooms`,
      {
        authenticated: true,
      }
    )

    return response.data
  },

  async getRecentActivity(): Promise<RecentActivityResponse> {
    const response = await apiClient.get<ApiEnvelope<RecentActivityResponse>>(
      `${ADMIN_API}/dashboard/recent-activity`,
      {
        authenticated: true,
      }
    )

    return response.data
  },
}
