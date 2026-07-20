import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import * as applicationsApi from "@/api/applications";
import * as internshipsApi from "@/api/internships";
import { applicationStatusLabels, ApplicationStatus } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function statusVariant(status: ApplicationStatus): "secondary" | "outline" {
  return status === ApplicationStatus.Accepted || status === ApplicationStatus.Rejected
    ? "secondary"
    : "outline";
}

export function MyApplicationsPage() {
  const { data: applications, isLoading } = useQuery({
    queryKey: ["applications", "mine"],
    queryFn: applicationsApi.getMyApplications,
  });

  const { data: internships } = useQuery({
    queryKey: ["internships"],
    queryFn: internshipsApi.getInternships,
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Mes candidatures</h1>

      {isLoading && <p className="text-muted-foreground">Chargement des candidatures...</p>}

      {!isLoading && applications?.length === 0 && (
        <p className="text-muted-foreground">
          Vous n'avez encore postulé à aucun stage — parcourez les stages ouverts pour commencer.
        </p>
      )}

      {applications && applications.length > 0 && (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Stage</TableHead>
                <TableHead>Postulé le</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Retour</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.map((application) => {
                const internship = internships?.find((i) => i.id === application.projectId);
                return (
                  <TableRow key={application.id}>
                    <TableCell className="font-medium">
                      {internship?.title ?? application.projectId}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(application.submittedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(application.status)}>
                        {applicationStatusLabels[application.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground" title={application.reviewerNote ?? undefined}>
                      {application.reviewerNote ?? "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        to={`/internships/${application.projectId}`}
                        className="text-sm underline underline-offset-2"
                      >
                        Voir
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
