import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import * as internshipsApi from "@/api/internships";
import { getApiErrorMessage } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TagInput } from "@/components/TagInput";

const projectSchema = z.object({
  title: z.string().min(1, "Project title is required"),
  description: z.string().min(1, "Description is required"),
  requiredSkills: z.array(z.string()),
  capacity: z
    .string()
    .min(1, "Capacity is required")
    .refine((v) => Number.isInteger(Number(v)) && Number(v) >= 1, "Capacity must be at least 1"),
  deadline: z.string().min(1, "Deadline is required"),
});

type ProjectForm = z.infer<typeof projectSchema>;

function toDateInputValue(iso: string): string {
  return iso.slice(0, 10);
}

export function ProjectFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: existingProject } = useQuery({
    queryKey: ["internships", id],
    queryFn: () => internshipsApi.getInternship(id!),
    enabled: isEditMode,
  });

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProjectForm>({
    resolver: zodResolver(projectSchema),
    defaultValues: { title: "", description: "", requiredSkills: [], capacity: "1", deadline: "" },
  });

  useEffect(() => {
    if (existingProject) {
      reset({
        title: existingProject.title,
        description: existingProject.description,
        requiredSkills: existingProject.requiredSkills,
        capacity: String(existingProject.capacity),
        deadline: toDateInputValue(existingProject.deadline),
      });
    }
  }, [existingProject, reset]);

  const mutation = useMutation({
    mutationFn: (values: ProjectForm) => {
      const payload = {
        title: values.title,
        description: values.description,
        requiredSkills: values.requiredSkills,
        capacity: Number(values.capacity),
        deadline: new Date(values.deadline).toISOString(),
      };
      return isEditMode ? internshipsApi.updateInternship(id!, payload) : internshipsApi.createInternship(payload);
    },
    onSuccess: () => {
      toast.success(isEditMode ? "Project updated." : "Project published.");
      queryClient.invalidateQueries({ queryKey: ["internships"] });
      navigate("/department/projects");
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not save the project.")),
  });

  const requiredSkills = watch("requiredSkills");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">{isEditMode ? "Edit Project" : "Post a New Project"}</h1>

      <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4 rounded-lg border p-6">
        <div className="space-y-1.5">
          <Label htmlFor="title">Project title</Label>
          <Input id="title" {...register("title")} />
          {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" rows={4} {...register("description")} />
          {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label>Required skills</Label>
          <TagInput value={requiredSkills} onChange={(tags) => setValue("requiredSkills", tags)} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="capacity">Capacity</Label>
            <Input id="capacity" type="number" min={1} {...register("capacity")} />
            {errors.capacity && <p className="text-sm text-destructive">{errors.capacity.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="deadline">Application deadline</Label>
            <Controller
              control={control}
              name="deadline"
              render={({ field }) => <Input id="deadline" type="date" {...field} />}
            />
            {errors.deadline && <p className="text-sm text-destructive">{errors.deadline.message}</p>}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => navigate("/department/projects")}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : isEditMode ? "Save changes" : "Publish Project"}
          </Button>
        </div>
      </form>
    </div>
  );
}
