import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import * as recommendationsApi from "@/api/recommendations";
import * as internshipsApi from "@/api/internships";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function RecommendationsPage() {
  const { data: recommendations, isLoading: isLoadingRecommendations } = useQuery({
    queryKey: ["recommendations", "for-me"],
    queryFn: recommendationsApi.getMyRecommendations,
  });

  const { data: internships } = useQuery({
    queryKey: ["internships"],
    queryFn: internshipsApi.getInternships,
  });

  const isLoading = isLoadingRecommendations;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Recommended For You</h1>
      <p className="text-muted-foreground">
        Ranked by AI based on your skills and profile. Updates automatically as new projects are posted.
      </p>

      {isLoading && <p className="text-muted-foreground">Loading recommendations...</p>}

      {!isLoading && recommendations?.recommendations.length === 0 && (
        <p className="text-muted-foreground">
          No recommendations yet — make sure your profile has skills listed, then check back soon.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {recommendations?.recommendations.map((entry) => {
          const internship = internships?.find((i) => i.id === entry.projectId);
          return (
            <div key={entry.projectId} className="flex flex-col gap-3 rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <Badge variant="secondary">{internship ? "Engineering" : "Project"}</Badge>
                <Badge className="bg-green-600 text-white hover:bg-green-600">
                  {Math.round(entry.score)}% Match
                </Badge>
              </div>
              <h3 className="font-semibold">{entry.title}</h3>
              {internship && (
                <>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{internship.description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {internship.requiredSkills.slice(0, 3).map((skill) => (
                      <Badge key={skill} variant="outline">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </>
              )}
              <div className="mt-auto flex justify-end pt-2">
                <Button size="sm" asChild>
                  <Link to={`/internships/${entry.projectId}`}>View &amp; Apply</Link>
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
