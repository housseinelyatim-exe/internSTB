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
      <h1 className="text-2xl font-semibold">Recommandé pour vous</h1>
      <p className="text-muted-foreground">
        Classé par IA selon vos compétences et votre profil. Mise à jour automatique à chaque nouveau projet publié.
      </p>

      {isLoading && <p className="text-muted-foreground">Chargement des recommandations...</p>}

      {!isLoading && recommendations?.recommendations.length === 0 && (
        <p className="text-muted-foreground">
          Aucune recommandation pour le moment — assurez-vous que votre profil contient des compétences, puis revenez bientôt.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {recommendations?.recommendations.map((entry) => {
          const internship = internships?.find((i) => i.id === entry.projectId);
          return (
            <div key={entry.projectId} className="flex flex-col gap-3 rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <Badge variant="secondary">{internship ? "Ingénierie" : "Projet"}</Badge>
                <Badge className="bg-green-600 text-white hover:bg-green-600">
                  {Math.round(entry.score)} % de compatibilité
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
