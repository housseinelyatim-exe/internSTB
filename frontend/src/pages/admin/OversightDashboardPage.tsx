import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import * as internshipsApi from "@/api/internships";
import * as applicationsApi from "@/api/applications";
import { ProjectStatus, applicationStatusLabels } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg border p-6 text-center">
      <span className="text-3xl font-semibold">{value}</span>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}

export function OversightDashboardPage() {
  const { data: internships } = useQuery({
    queryKey: ["internships"],
    queryFn: internshipsApi.getInternships,
  });

  const { data: applications } = useQuery({
    queryKey: ["applications", "all"],
    queryFn: applicationsApi.getAllApplications,
  });

  const openProjects = useMemo(
    () => (internships ?? []).filter((i) => i.status === ProjectStatus.Open).length,
    [internships],
  );

  const departmentCount = useMemo(
    () => new Set((internships ?? []).map((i) => i.departmentId)).size,
    [internships],
  );

  const recentApplications = useMemo(
    () =>
      [...(applications ?? [])]
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
        .slice(0, 8),
    [applications],
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Platform Oversight</h1>

      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        <StatTile label="Open Projects" value={String(openProjects)} />
        <StatTile label="Total Applications" value={String(applications?.length ?? 0)} />
        <StatTile label="Departments Posting" value={String(departmentCount)} />
        <StatTile label="Total Interns" value="—" />
      </div>
      <p className="text-sm text-muted-foreground">
        "Total Interns" isn't available yet — it needs a list-all-users endpoint on Identity.Service (see
        Manage Accounts). "Departments Posting" is derived from distinct departments that have posted at
        least one project, not a full department count.
      </p>

      <h2 className="text-lg font-semibold">Recent Applications</h2>
      {recentApplications.length === 0 ? (
        <p className="text-muted-foreground">No applications yet.</p>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentApplications.map((application) => {
                const project = internships?.find((i) => i.id === application.projectId);
                return (
                  <TableRow key={application.id}>
                    <TableCell className="font-medium">{project?.title ?? application.projectId}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{applicationStatusLabels[application.status]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(application.submittedAt).toLocaleString()}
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
