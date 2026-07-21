import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import * as recommendationsApi from "@/api/recommendations";
import * as internshipsApi from "@/api/internships";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { InternshipCardSkeleton } from "@/components/InternshipCardSkeleton";

function scoreBadgeClass(score: number) {
  if (score >= 70) return "border-transparent bg-emerald-600 text-white";
  if (score >= 40) return "border-transparent bg-amber-500 text-white";
  return "border-transparent bg-muted text-muted-foreground";
}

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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Recommandé pour vous</h1>
        <p className="mt-1 text-muted-foreground">
          Classé par IA selon vos compétences et votre profil. Mise à jour automatique à chaque
          nouveau projet publié.
        </p>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <InternshipCardSkeleton key={i} />
          ))}
        </div>
      )}

      {!isLoading && recommendations?.recommendations.length === 0 && (
        <EmptyState
          icon={Sparkles}
          title="Aucune recommandation pour le moment"
          description="Assurez-vous que votre profil contient des compétences, puis revenez bientôt."
        />
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {recommendations?.recommendations.map((entry) => {
          const internship = internships?.find((i) => i.id === entry.projectId);
          return (
            <div
              key={entry.projectId}
              className="group flex flex-col gap-3 rounded-xl border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <Badge className={scoreBadgeClass(entry.score)}>
                  <Sparkles className="mr-1 h-3 w-3" />
                  {Math.round(entry.score)} % de compatibilité
                </Badge>
              </div>
              <h3 className="font-semibold transition-colors group-hover:text-primary">
                {entry.title}
              </h3>
              {internship && (
                <>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {internship.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {internship.requiredSkills.slice(0, 3).map((skill) => (
                      <Badge key={skill} variant="outline">
                        {skill}
                      </Badge>
                    ))}
                    {internship.requiredSkills.length > 3 && (
                      <Badge variant="outline">+{internship.requiredSkills.length - 3}</Badge>
                    )}
                  </div>
                </>
              )}
              <div className="mt-auto pt-2">
                <Button size="sm" className="w-full" asChild>
                  <Link to={`/internships/${entry.projectId}`}>Voir et postuler</Link>
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
