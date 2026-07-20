import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import * as internshipsApi from "@/api/internships";
import * as applicationsApi from "@/api/applications";
import { useAuth } from "@/contexts/AuthContext";
import { ProjectStatus } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function MyProjectsPage() {
  const { user } = useAuth();

  const { data: internships, isLoading } = useQuery({
    queryKey: ["internships"],
    queryFn: internshipsApi.getInternships,
  });

  const { data: applications } = useQuery({
    queryKey: ["applications", "all"],
    queryFn: applicationsApi.getAllApplications,
  });

  const myProjects = useMemo(
    () => (internships ?? []).filter((i) => i.departmentId === user?.id),
    [internships, user?.id],
  );

  const applicantCountByProject = useMemo(() => {
    const counts = new Map<string, number>();
    for (const application of applications ?? []) {
      counts.set(application.projectId, (counts.get(application.projectId) ?? 0) + 1);
    }
    return counts;
  }, [applications]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">My Projects</h1>
        <Button asChild>
          <Link to="/department/projects/new">+ New Project</Link>
        </Button>
      </div>

      {isLoading && <p className="text-muted-foreground">Loading projects...</p>}

      {!isLoading && myProjects.length === 0 && (
        <p className="text-muted-foreground">You haven't posted any projects yet.</p>
      )}

      {myProjects.length > 0 && (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Applicants</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {myProjects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell className="font-medium">{project.title}</TableCell>
                  <TableCell>
                    <Badge variant={project.status === ProjectStatus.Open ? "secondary" : "outline"}>
                      {project.status === ProjectStatus.Open ? "Open" : "Closed"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {applicantCountByProject.get(project.id) ?? 0}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(project.deadline).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      to={`/department/projects/${project.id}/edit`}
                      className="text-sm underline underline-offset-2"
                    >
                      Edit
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
