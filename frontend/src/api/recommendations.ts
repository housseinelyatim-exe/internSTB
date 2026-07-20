import { apiClient } from "./client";
import type { RecommendationsResponse } from "./types";

export async function getMyRecommendations(): Promise<RecommendationsResponse> {
  const { data } = await apiClient.get<RecommendationsResponse>("/api/recommendations/for-me");
  return data;
}
