import { apiClient } from "./client";
import type { ProfileResponse, UpdateProfileRequest } from "./types";

export async function getMyProfile(): Promise<ProfileResponse | null> {
  try {
    const { data } = await apiClient.get<ProfileResponse>("/api/profile/me");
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

export async function getInternProfile(internId: string): Promise<ProfileResponse | null> {
  try {
    const { data } = await apiClient.get<ProfileResponse>(`/api/profile/${internId}`);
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

export async function upsertMyProfile(request: UpdateProfileRequest): Promise<ProfileResponse> {
  const { data } = await apiClient.put<ProfileResponse>("/api/profile/me", request);
  return data;
}

export async function uploadMyCv(file: File): Promise<ProfileResponse> {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await apiClient.put<ProfileResponse>("/api/profile/me/cv", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function uploadMyPicture(file: File): Promise<ProfileResponse> {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await apiClient.put<ProfileResponse>("/api/profile/me/picture", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}
