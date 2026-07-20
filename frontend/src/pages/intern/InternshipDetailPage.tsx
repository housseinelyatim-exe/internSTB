import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import * as internshipsApi from "@/api/internships";
import * as applicationsApi from "@/api/applications";
import { getApiErrorMessage } from "@/api/client";
import { applicationStatusLabels } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function InternshipDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: internship, isLoading } = useQuery({
    queryKey: ["internships", id],
    queryFn: () => internshipsApi.getInternship(id!),
    enabled: Boolean(id),
  });

  const { data: myApplications } = useQuery({
    queryKey: ["applications", "mine"],
    queryFn: applicationsApi.getMyApplications,
  });

  const existingApplication = myApplications?.find((a) => a.projectId === id);

  const applyMutation = useMutation({
    mutationFn: () => applicationsApi.applyToInternship({ projectId: id! }),
    onSuccess: () => {
      toast.success("Candidature envoyée !");
      queryClient.invalidateQueries({ queryKey: ["applications", "mine"] });
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Impossible d'envoyer votre candidature.")),
  });

  if (isLoading) {
    return <p className="text-muted-foreground">Chargement...</p>;
  }

  if (!internship) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">Ce stage est introuvable.</p>
        <Button variant="secondary" onClick={() => navigate("/internships")}>
          Retour à Parcourir les stages
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/internships" className="text-sm underline underline-offset-2">
        ← Retour à Parcourir les stages
      </Link>

      <div className="flex flex-col gap-8 md:flex-row">
        <div className="flex-1 space-y-6">
          <div className="flex items-center gap-3">
            <Badge variant="secondary">Ingénierie</Badge>
            <span className="text-sm text-muted-foreground">
              Capacité {internship.capacity} · Date limite{" "}
              {new Date(internship.deadline).toLocaleDateString()}
            </span>
          </div>

          <h1 className="text-2xl font-semibold">{internship.title}</h1>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold">À propos de ce projet</h2>
            <p className="text-muted-foreground">{internship.description}</p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold">Compétences</h2>
            <div className="flex flex-wrap gap-1.5">
              {internship.requiredSkills.map((skill) => (
                <Badge key={skill} variant="secondary">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <div className="w-full space-y-4 rounded-lg border p-6 md:w-80">
          {existingApplication ? (
            <>
              <Badge variant="secondary" className="w-fit">
                {applicationStatusLabels[existingApplication.status]}
              </Badge>
              <p className="text-sm text-muted-foreground">
                Vous avez postulé à ce stage le{" "}
                {new Date(existingApplication.submittedAt).toLocaleDateString()}.
              </p>
            </>
          ) : (
            <>
              <Button className="w-full" onClick={() => applyMutation.mutate()} disabled={applyMutation.isPending}>
                {applyMutation.isPending ? "Candidature en cours..." : "Postuler maintenant"}
              </Button>
              <p className="text-sm text-muted-foreground">Vous n'avez pas encore postulé à ce stage.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
