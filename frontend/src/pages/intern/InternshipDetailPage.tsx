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
      toast.success("Application submitted!");
      queryClient.invalidateQueries({ queryKey: ["applications", "mine"] });
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not submit your application.")),
  });

  if (isLoading) {
    return <p className="text-muted-foreground">Loading...</p>;
  }

  if (!internship) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">This internship could not be found.</p>
        <Button variant="secondary" onClick={() => navigate("/internships")}>
          Back to Browse Internships
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/internships" className="text-sm underline underline-offset-2">
        ← Back to Browse Internships
      </Link>

      <div className="flex flex-col gap-8 md:flex-row">
        <div className="flex-1 space-y-6">
          <div className="flex items-center gap-3">
            <Badge variant="secondary">Engineering</Badge>
            <span className="text-sm text-muted-foreground">
              Capacity {internship.capacity} · Deadline{" "}
              {new Date(internship.deadline).toLocaleDateString()}
            </span>
          </div>

          <h1 className="text-2xl font-semibold">{internship.title}</h1>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold">About this project</h2>
            <p className="text-muted-foreground">{internship.description}</p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-semibold">Skills</h2>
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
                You applied to this internship on{" "}
                {new Date(existingApplication.submittedAt).toLocaleDateString()}.
              </p>
            </>
          ) : (
            <>
              <Button className="w-full" onClick={() => applyMutation.mutate()} disabled={applyMutation.isPending}>
                {applyMutation.isPending ? "Applying..." : "Apply Now"}
              </Button>
              <p className="text-sm text-muted-foreground">You haven't applied to this internship yet.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
