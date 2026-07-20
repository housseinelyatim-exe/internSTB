import { useMemo, useState } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import * as applicationsApi from "@/api/applications";
import * as internshipsApi from "@/api/internships";
import * as usersApi from "@/api/users";
import * as profileApi from "@/api/profile";
import { useAuth } from "@/contexts/AuthContext";
import { getApiErrorMessage } from "@/api/client";
import { ApplicationStatus, applicationStatusLabels, educationLevelLabels } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function ReviewApplicationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [viewingInternId, setViewingInternId] = useState<string | null>(null);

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

  const viewingProfileQuery = useQuery({
    queryKey: ["profile", viewingInternId],
    queryFn: () => profileApi.getInternProfile(viewingInternId!),
    enabled: Boolean(viewingInternId),
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, from, to }: { id: string; from: ApplicationStatus; to: ApplicationStatus }) => {
      // The backend enforces Submitted -> Reviewed -> Accepted/Rejected as a
      // strict state machine; a fresh application can't jump straight to
      // Accepted/Rejected, so pass through Reviewed first when needed.
      if (from === ApplicationStatus.Submitted && to !== ApplicationStatus.Reviewed) {
        await applicationsApi.updateApplicationStatus(id, { status: ApplicationStatus.Reviewed });
      }
      return applicationsApi.updateApplicationStatus(id, { status: to });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["applications", "all"] });
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not update the application.")),
  });

  const viewingProfile = viewingProfileQuery.data;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Applications</h1>

      {isLoading && <p className="text-muted-foreground">Loading applications...</p>}

      {!isLoading && myApplications.length === 0 && (
        <p className="text-muted-foreground">No one has applied to your projects yet.</p>
      )}

      {myApplications.length > 0 && (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Intern</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Applied</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {myApplications.map((application) => {
                const project = internships?.find((i) => i.id === application.projectId);
                const isPending =
                  application.status === ApplicationStatus.Submitted ||
                  application.status === ApplicationStatus.Reviewed;
                return (
                  <TableRow key={application.id}>
                    <TableCell className="font-medium">
                      <button
                        type="button"
                        className="underline underline-offset-2"
                        onClick={() => setViewingInternId(application.internId)}
                      >
                        {internDisplayNameById.get(application.internId) ?? application.internId}
                      </button>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{project?.title ?? application.projectId}</TableCell>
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
                              statusMutation.mutate({
                                id: application.id,
                                from: application.status,
                                to: ApplicationStatus.Rejected,
                              })
                            }
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            disabled={statusMutation.isPending}
                            onClick={() =>
                              statusMutation.mutate({
                                id: application.id,
                                from: application.status,
                                to: ApplicationStatus.Accepted,
                              })
                            }
                          >
                            Accept
                          </Button>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">No action needed</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={Boolean(viewingInternId)} onOpenChange={(open) => !open && setViewingInternId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Intern Profile</DialogTitle>
          </DialogHeader>
          {viewingProfileQuery.isLoading && <p className="text-muted-foreground">Loading...</p>}
          {!viewingProfileQuery.isLoading && !viewingProfile && (
            <p className="text-muted-foreground">This intern hasn't filled in their profile yet.</p>
          )}
          {viewingProfile && (
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-muted-foreground">Full name</p>
                <p className="font-medium">{viewingProfile.fullName}</p>
              </div>
              <div>
                <p className="text-muted-foreground">School</p>
                <p className="font-medium">{viewingProfile.school}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Education level</p>
                <p className="font-medium">{educationLevelLabels[viewingProfile.educationLevel]}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Skills</p>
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
                  View CV ({viewingProfile.cvFileName})
                </a>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
