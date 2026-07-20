import { apiClient } from "./client";
import type { ApplicationResponse, CreateApplicationRequest, UpdateApplicationStatusRequest } from "./types";

export async function applyToInternship(request: CreateApplicationRequest): Promise<ApplicationResponse> {
  const { data } = await apiClient.post<ApplicationResponse>("/api/applications", request);
  return data;
}

export async function getMyApplications(): Promise<ApplicationResponse[]> {
  const { data } = await apiClient.get<ApplicationResponse[]>("/api/applications/mine");
  return data;
}

export async function getAllApplications(): Promise<ApplicationResponse[]> {
  const { data } = await apiClient.get<ApplicationResponse[]>("/api/applications");
  return data;
}

export async function updateApplicationStatus(
  id: string,
  request: UpdateApplicationStatusRequest,
): Promise<ApplicationResponse> {
  const { data } = await apiClient.put<ApplicationResponse>(`/api/applications/${id}/status`, request);
  return data;
}
