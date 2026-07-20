import { apiClient } from "./client";

export interface UserSummary {
  id: string;
  email: string;
  role: string;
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
