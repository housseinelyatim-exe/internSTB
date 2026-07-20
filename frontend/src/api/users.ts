import { apiClient } from "./client";
import type { Role } from "./types";

export interface UserSummary {
  id: string;
  email: string;
  role: string;
  isActive: boolean;
}

export async function getUserById(id: string): Promise<UserSummary | null> {
  try {
    const { data } = await apiClient.get<UserSummary>(`/api/users/${id}`);
    return data;
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "response" in error &&
      (error as { response?: { status?: number } }).response?.status === 404
    ) {
      return null;
    }
    throw error;
  }
}

export async function getAllUsers(): Promise<UserSummary[]> {
  const { data } = await apiClient.get<UserSummary[]>("/api/users");
  return data;
}

export async function setUserStatus(id: string, isActive: boolean): Promise<UserSummary> {
  const { data } = await apiClient.put<UserSummary>(`/api/users/${id}/status`, { isActive });
  return data;
}

export async function createAccount(email: string, password: string, role: Role): Promise<UserSummary> {
  const { data } = await apiClient.post<UserSummary>("/api/users", { email, password, role });
  return data;
}
