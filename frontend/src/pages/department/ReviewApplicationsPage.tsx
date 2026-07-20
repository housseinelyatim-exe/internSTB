import { useMemo, useState } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import * as applicationsApi from "@/api/applications";
import * as internshipsApi from "@/api/internships";
import * as usersApi from "@/api/users";
import * as profileApi from "@/api/profile";
import { useAuth } from "@/contexts/AuthContext";
import { getApiErrorMessage } from "@/api/client";
import { ApplicationStatus, applicationStatusLabels, educationLevelLabels, Gender } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/UserAvatar";

export function ReviewApplicationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [viewingInternId, setViewingInternId] = useState<string | null>(null);
  const [decision, setDecision] = useState<{
    id: string;
    from: ApplicationStatus;
    to: ApplicationStatus;
  } | null>(null);
  const [feedbackText, setFeedbackText] = useState("");

  const { data: internships } = useQuery({
    queryKey: ["internships"],
    queryFn: internshipsApi.getInternships,
  });

  const { data: applications, isLoading } = useQuery({
    queryKey: ["applications", "all"],
    queryFn: applicationsApi.getAllApplications,
  });

  const myProjectIds = useMemo(
    () => new Set((internships ?? []).filter((i) => i.departmentId === user?.id).map((i) => i.id)),
    [internships, user?.id],
  );

  const myApplications = useMemo(
    () => (applications ?? []).filter((a) => myProjectIds.has(a.projectId)),
    [applications, myProjectIds],
  );

  const applicationsByProject = useMemo(() => {
    const groups = new Map<string, typeof myApplications>();
    myApplications.forEach((application) => {
      const list = groups.get(application.projectId) ?? [];
      list.push(application);
      groups.set(application.projectId, list);
    });
    return [...groups.entries()].map(([projectId, apps]) => ({
      projectId,
      project: internships?.find((i) => i.id === projectId),
      applications: apps,
    }));
  }, [myApplications, internships]);

  const internIds = useMemo(() => [...new Set(myApplications.map((a) => a.internId))], [myApplications]);

  // Prefer the intern's profile (has their real name); fall back to their
  // account email if they haven't filled in a profile yet.
  const profileQueries = useQueries({
    queries: internIds.map((internId) => ({
      queryKey: ["profile", internId],
      queryFn: () => profileApi.getInternProfile(internId),
    })),
  });
  const userQueries = useQueries({
    queries: internIds.map((internId) => ({
      queryKey: ["users", internId],
      queryFn: () => usersApi.getUserById(internId),
    })),
  });

  const internDisplayNameById = useMemo(() => {
    const map = new Map<string, string>();
    internIds.forEach((internId, index) => {
      const name = profileQueries[index]?.data?.fullName;
      const email = userQueries[index]?.data?.email;
      map.set(internId, name ?? email ?? internId);
    });
    return map;
  }, [internIds, profileQueries, userQueries]);

  const internProfileById = useMemo(() => {
    const map = new Map<string, (typeof profileQueries)[number]["data"]>();
    internIds.forEach((internId, index) => {
      map.set(internId, profileQueries[index]?.data);
    });
    return map;
  }, [internIds, profileQueries]);

  const viewingProfileQuery = useQuery({
    queryKey: ["profile", viewingInternId],
    queryFn: () => profileApi.getInternProfile(viewingInternId!),
    enabled: Boolean(viewingInternId),
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      from,
      to,
      reviewerNote,
    }: {
      id: string;
      from: ApplicationStatus;
      to: ApplicationStatus;
      reviewerNote?: string;
    }) => {
      // The backend enforces Submitted -> Reviewed -> Accepted/Rejected as a
      // strict state machine; a fresh application can't jump straight to
      // Accepted/Rejected, so pass through Reviewed first when needed.
      if (from === ApplicationStatus.Submitted && to !== ApplicationStatus.Reviewed) {
        await applicationsApi.updateApplicationStatus(id, { status: ApplicationStatus.Reviewed });
      }
      return applicationsApi.updateApplicationStatus(id, { status: to, reviewerNote });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["applications", "all"] });
      setDecision(null);
      setFeedbackText("");
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Impossible de mettre à jour la candidature.")),
  });

  const viewingProfile = viewingProfileQuery.data;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Candidatures</h1>

      {isLoading && <p className="text-muted-foreground">Chargement des candidatures...</p>}

      {!isLoading && myApplications.length === 0 && (
        <p className="text-muted-foreground">Personne n'a encore postulé à vos projets.</p>
      )}

      {applicationsByProject.length > 0 && (
        <div className="space-y-6">
          {applicationsByProject.map(({ projectId, project, applications: projectApplications }) => (
            <div key={projectId} className="space-y-2">
              <h2 className="text-lg font-semibold">{project?.title ?? "Projet inconnu"}</h2>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Stagiaire</TableHead>
                      <TableHead>Postulé le</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {projectApplications.map((application) => {
                      const isPending =
                        application.status === ApplicationStatus.Submitted ||
                        application.status === ApplicationStatus.Reviewed;
                      const internProfile = internProfileById.get(application.internId);
                      return (
                        <TableRow key={application.id}>
                          <TableCell className="font-medium">
                            <button
                              type="button"
                              className="flex items-center gap-2 underline underline-offset-2"
                              onClick={() => setViewingInternId(application.internId)}
                            >
                              <UserAvatar
                                pictureUrl={internProfile?.profilePictureUrl}
                                gender={internProfile?.gender}
                                size="sm"
                              />
                              {internDisplayNameById.get(application.internId) ?? application.internId}
                            </button>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {new Date(application.submittedAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{applicationStatusLabels[application.status]}</Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {isPending ? (
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  disabled={statusMutation.isPending}
                                  onClick={() =>
                                    setDecision({
                                      id: application.id,
                                      from: application.status,
                                      to: ApplicationStatus.Rejected,
                                    })
                                  }
                                >
                                  Refuser
                                </Button>
                                <Button
                                  size="sm"
                                  disabled={statusMutation.isPending}
                                  onClick={() =>
                                    setDecision({
                                      id: application.id,
                                      from: application.status,
                                      to: ApplicationStatus.Accepted,
                                    })
                                  }
                                >
                                  Accepter
                                </Button>
                              </div>
                            ) : (
                              <span className="text-sm text-muted-foreground">Aucune action requise</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={Boolean(viewingInternId)} onOpenChange={(open) => !open && setViewingInternId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Profil du stagiaire</DialogTitle>
          </DialogHeader>
          {viewingProfileQuery.isLoading && <p className="text-muted-foreground">Chargement...</p>}
          {!viewingProfileQuery.isLoading && !viewingProfile && (
            <p className="text-muted-foreground">Ce stagiaire n'a pas encore rempli son profil.</p>
          )}
          {viewingProfile && (
            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-3">
                <UserAvatar
                  pictureUrl={viewingProfile.profilePictureUrl}
                  gender={viewingProfile.gender}
                  size="lg"
                  className="size-16"
                />
                <div>
                  <p className="font-medium">{viewingProfile.fullName}</p>
                  <p className="text-muted-foreground">{viewingProfile.gender === Gender.Female ? "Femme" : "Homme"}</p>
                </div>
              </div>
              <div>
                <p className="text-muted-foreground">École</p>
                <p className="font-medium">{viewingProfile.school}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Niveau d'études</p>
                <p className="font-medium">{educationLevelLabels[viewingProfile.educationLevel]}</p>
              </div>
              {viewingProfile.nationalIdNumber && (
                <div>
                  <p className="text-muted-foreground">Numéro de carte d'identité nationale</p>
                  <p className="font-medium">{viewingProfile.nationalIdNumber}</p>
                </div>
              )}
              {viewingProfile.passportNumber && (
                <div>
                  <p className="text-muted-foreground">Numéro de passeport</p>
                  <p className="font-medium">{viewingProfile.passportNumber}</p>
                </div>
              )}
              <div>
                <p className="text-muted-foreground">Compétences</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {viewingProfile.skills.map((skill) => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
              {viewingProfile.cvUrl && (
                <a href={viewingProfile.cvUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                  Voir le CV ({viewingProfile.cvFileName})
                </a>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(decision)} onOpenChange={(open) => !open && setDecision(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {decision?.to === ApplicationStatus.Accepted ? "Accepter la candidature" : "Refuser la candidature"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <label htmlFor="feedback" className="text-sm text-muted-foreground">
              Retour pour le stagiaire (facultatif) — ce message lui sera envoyé par e-mail.
            </label>
            <Textarea
              id="feedback"
              rows={4}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="ex. Profil intéressant, mais nous recherchons plus d'expérience en..."
            />
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDecision(null)} disabled={statusMutation.isPending}>
              Annuler
            </Button>
            <Button
              disabled={statusMutation.isPending}
              onClick={() =>
                decision &&
                statusMutation.mutate({
                  ...decision,
                  reviewerNote: feedbackText.trim() || undefined,
                })
              }
            >
              Confirmer {decision?.to === ApplicationStatus.Accepted ? "l'acceptation" : "le refus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
