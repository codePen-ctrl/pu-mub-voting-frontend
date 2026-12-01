
import { apiClient } from "./api-client";
import type { ApiResponse } from "./api-types";

const AUTH_BASE = "/api/auth";

export interface SignupInput {
  email: string;
  password: string;
}

export interface AdminSignupInput extends SignupInput {
  adminCode: string;
}

export interface EmailCodeInput {
  email: string;
  code: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput extends EmailCodeInput {
  newPassword: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export const authApi = {
  signup(input: SignupInput) {
    return apiClient.post<ApiResponse<unknown>>(
      `${AUTH_BASE}/signup`,
      input,
    );
  },

  adminSignup(input: AdminSignupInput) {
    return apiClient.post<ApiResponse<unknown>>(
      `${AUTH_BASE}/admin/signup`,
      input,
    );
  },

  verifyEmail(input: EmailCodeInput) {
    return apiClient.post<ApiResponse<unknown>>(
      `${AUTH_BASE}/verify-email`,
      input,
    );
  },

  resendVerificationCode(input: ForgotPasswordInput) {
    return apiClient.post<ApiResponse<unknown>>(
      `${AUTH_BASE}/resend-verification-code`,
      input,
    );
  },

  login(input: SignupInput) {
    return apiClient.post<ApiResponse<unknown>>(
      `${AUTH_BASE}/login`,
      input,
    );
  },

  refresh() {
    return apiClient.post<{ refreshed: true }>(
      `${AUTH_BASE}/refresh`,
    );
  },

  logout() {
    return apiClient.post<ApiResponse<unknown>>(
      `${AUTH_BASE}/logout`,
    );
  },

  forgotPassword(input: ForgotPasswordInput) {
    return apiClient.post<ApiResponse<unknown>>(
      `${AUTH_BASE}/forgot-password`,
      input,
    );
  },

  verifyResetCode(input: EmailCodeInput) {
    return apiClient.post<ApiResponse<unknown>>(
      `${AUTH_BASE}/verify-reset-code`,
      input,
    );
  },

  resetPassword(input: ResetPasswordInput) {
    return apiClient.post<ApiResponse<unknown>>(
      `${AUTH_BASE}/reset-password`,
      input,
    );
  },

  changePassword(input: ChangePasswordInput) {
    return apiClient.post<ApiResponse<unknown>>(
      `${AUTH_BASE}/change-password`,
      input,
      { authenticated: true },
    );
  },

  me() {
    return apiClient.get<ApiResponse<unknown>>(
      `${AUTH_BASE}/me`,
      { authenticated: true },
    );
  },
};
