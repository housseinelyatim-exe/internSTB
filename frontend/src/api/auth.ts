import { apiClient } from "./client";
import type {
  AuthResponse,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
} from "./types";

export async function register(request: RegisterRequest): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/api/auth/register", request);
  return data;
}

export async function login(request: LoginRequest): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/api/auth/login", request);
  return data;
}

export async function forgotPassword(request: ForgotPasswordRequest): Promise<{ message: string }> {
  const { data } = await apiClient.post<{ message: string }>("/api/auth/forgot-password", request);
  return data;
}

export async function resetPassword(request: ResetPasswordRequest): Promise<{ message: string }> {
  const { data } = await apiClient.post<{ message: string }>("/api/auth/reset-password", request);
  return data;
}

export async function changePassword(request: ChangePasswordRequest): Promise<{ message: string }> {
  const { data } = await apiClient.put<{ message: string }>("/api/auth/change-password", request);
  return data;
}
