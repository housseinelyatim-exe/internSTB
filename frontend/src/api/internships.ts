import { apiClient } from "./client";
import type { CreateInternshipRequest, InternshipResponse, UpdateInternshipRequest } from "./types";

export async function getInternships(): Promise<InternshipResponse[]> {
  const { data } = await apiClient.get<InternshipResponse[]>("/api/internships");
  return data;
}

export async function getInternship(id: string): Promise<InternshipResponse> {
  const { data } = await apiClient.get<InternshipResponse>(`/api/internships/${id}`);
  return data;
}

export async function createInternship(request: CreateInternshipRequest): Promise<InternshipResponse> {
  const { data } = await apiClient.post<InternshipResponse>("/api/internships", request);
  return data;
}

export async function updateInternship(id: string, request: UpdateInternshipRequest): Promise<InternshipResponse> {
  const { data } = await apiClient.put<InternshipResponse>(`/api/internships/${id}`, request);
  return data;
}

export async function deleteInternship(id: string): Promise<void> {
  await apiClient.delete(`/api/internships/${id}`);
}
