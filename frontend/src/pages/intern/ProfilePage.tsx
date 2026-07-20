import { useEffect, useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import * as profileApi from "@/api/profile";
import * as authApi from "@/api/auth";
import { getApiErrorMessage } from "@/api/client";
import { EducationLevel, educationLevelLabels, Gender } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TagInput } from "@/components/TagInput";
import { UserAvatar } from "@/components/UserAvatar";
import { CropImageDialog } from "@/components/CropImageDialog";
import { Upload } from "lucide-react";

const genderLabels: Record<Gender, string> = {
  [Gender.Male]: "Homme",
  [Gender.Female]: "Femme",
};

const profileSchema = z
  .object({
    fullName: z.string().min(1, "Le nom complet est requis"),
    gender: z.nativeEnum(Gender),
    school: z.string().min(1, "L'école est requise"),
    educationLevel: z.nativeEnum(EducationLevel),
    studentType: z.enum(["local", "international"]),
    nationalIdNumber: z.string().optional(),
    passportNumber: z.string().optional(),
    skills: z.array(z.string()),
  })
  .superRefine((data, ctx) => {
    if (data.studentType === "local" && !data.nationalIdNumber?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La carte d'identité nationale est requise pour les étudiants locaux",
        path: ["nationalIdNumber"],
      });
    }
    if (data.studentType === "international" && !data.passportNumber?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Le numéro de passeport est requis pour les étudiants internationaux",
        path: ["passportNumber"],
      });
    }
  });

type ProfileForm = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Le mot de passe actuel est requis"),
    newPassword: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères"),
    confirmPassword: z.string().min(1, "Veuillez confirmer votre mot de passe"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

type PasswordForm = z.infer<typeof passwordSchema>;

export function ProfilePage() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const pictureInputRef = useRef<HTMLInputElement>(null);
  const [pictureToCrop, setPictureToCrop] = useState<File | null>(null);

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: profileApi.getMyProfile,
  });

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: "",
      gender: Gender.Male,
      school: "",
      educationLevel: EducationLevel.Bachelor,
      studentType: "local",
      nationalIdNumber: "",
      passportNumber: "",
      skills: [],
    },
  });

  useEffect(() => {
    if (profile) {
      reset({
        fullName: profile.fullName,
        gender: profile.gender ?? Gender.Male,
        school: profile.school,
        educationLevel: profile.educationLevel,
        studentType: profile.passportNumber ? "international" : "local",
        nationalIdNumber: profile.nationalIdNumber ?? "",
        passportNumber: profile.passportNumber ?? "",
        skills: profile.skills,
      });
    }
  }, [profile, reset]);

  const saveProfileMutation = useMutation({
    mutationFn: profileApi.upsertMyProfile,
    onSuccess: () => {
      toast.success("Profil enregistré.");
      queryClient.invalidateQueries({ queryKey: ["profile", "me"] });
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Impossible d'enregistrer votre profil.")),
  });

  const uploadCvMutation = useMutation({
    mutationFn: profileApi.uploadMyCv,
    onSuccess: () => {
      toast.success("CV téléversé.");
      setSelectedFileName(null);
      queryClient.invalidateQueries({ queryKey: ["profile", "me"] });
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Impossible de téléverser votre CV.")),
  });

  const uploadPictureMutation = useMutation({
    mutationFn: profileApi.uploadMyPicture,
    onSuccess: () => {
      toast.success("Photo de profil mise à jour.");
      queryClient.invalidateQueries({ queryKey: ["profile", "me"] });
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Impossible de téléverser votre photo.")),
  });

  const changePasswordMutation = useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: () => {
      toast.success("Mot de passe modifié avec succès.");
      passwordForm.reset();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Impossible de modifier votre mot de passe.")),
  });

  const passwordForm = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema) });

  function onSaveProfile(values: ProfileForm) {
    saveProfileMutation.mutate({
      fullName: values.fullName,
      gender: values.gender,
      school: values.school,
      educationLevel: values.educationLevel,
      skills: values.skills,
      nationalIdNumber: values.studentType === "local" ? values.nationalIdNumber : undefined,
      passportNumber: values.studentType === "international" ? values.passportNumber : undefined,
    });
  }

  function onFileSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFileName(file.name);
      uploadCvMutation.mutate(file);
    }
  }

  function onPictureSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      setPictureToCrop(file);
    }
    event.target.value = "";
  }

  function onPictureCropped(croppedFile: File) {
    setPictureToCrop(null);
    uploadPictureMutation.mutate(croppedFile);
  }

  function onChangePassword(values: PasswordForm) {
    changePasswordMutation.mutate({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    });
  }

  if (isLoading) {
    return <p className="text-muted-foreground">Chargement du profil...</p>;
  }

  const skills = watch("skills");
  const studentType = watch("studentType");
  const gender = watch("gender");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Mon profil</h1>

      <div className="flex items-center gap-4 rounded-lg border p-6">
        <UserAvatar pictureUrl={profile?.profilePictureUrl} gender={gender} size="lg" className="size-20" />
        <div className="space-y-2">
          <input
            ref={pictureInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onPictureSelected}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => pictureInputRef.current?.click()}
            disabled={uploadPictureMutation.isPending}
          >
            {uploadPictureMutation.isPending
              ? "Téléversement..."
              : profile?.profilePictureUrl
                ? "Changer la photo"
                : "Ajouter une photo"}
          </Button>
          <p className="text-sm text-muted-foreground">
            Facultatif. Si vous n'en téléversez pas, un avatar par défaut basé sur votre genre est affiché.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSaveProfile)} className="space-y-4 rounded-lg border p-6">
        <h2 className="text-lg font-semibold">Informations personnelles</h2>

        <div className="space-y-1.5">
          <Label htmlFor="fullName">Nom complet</Label>
          <Input id="fullName" {...register("fullName")} />
          {errors.fullName && <p className="text-sm text-destructive">{errors.fullName.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="gender">Genre</Label>
          <Controller
            control={control}
            name="gender"
            render={({ field }) => (
              <Select
                value={String(field.value)}
                onValueChange={(value) => field.onChange(Number(value) as Gender)}
              >
                <SelectTrigger id="gender" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(genderLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="school">École</Label>
          <Input id="school" {...register("school")} />
          {errors.school && <p className="text-sm text-destructive">{errors.school.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="educationLevel">Niveau d'études</Label>
          <Controller
            control={control}
            name="educationLevel"
            render={({ field }) => (
              <Select
                value={String(field.value)}
                onValueChange={(value) => field.onChange(Number(value) as EducationLevel)}
              >
                <SelectTrigger id="educationLevel" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(educationLevelLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="studentType">Type d'étudiant</Label>
          <Controller
            control={control}
            name="studentType"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="studentType" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="local">Étudiant local</SelectItem>
                  <SelectItem value="international">Étudiant international</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>

        {studentType === "local" ? (
          <div className="space-y-1.5">
            <Label htmlFor="nationalIdNumber">Numéro de carte d'identité nationale</Label>
            <Input id="nationalIdNumber" {...register("nationalIdNumber")} />
            {errors.nationalIdNumber && (
              <p className="text-sm text-destructive">{errors.nationalIdNumber.message}</p>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="passportNumber">Numéro de passeport</Label>
            <Input id="passportNumber" {...register("passportNumber")} />
            {errors.passportNumber && (
              <p className="text-sm text-destructive">{errors.passportNumber.message}</p>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <Label>Compétences</Label>
          <TagInput value={skills} onChange={(tags) => setValue("skills", tags)} />
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Enregistrement..." : "Enregistrer les modifications"}
          </Button>
        </div>
      </form>

      <div className="space-y-4 rounded-lg border p-6">
        <h2 className="text-lg font-semibold">Mot de passe &amp; sécurité</h2>
        <p className="text-sm text-muted-foreground">Mettez à jour le mot de passe utilisé pour vous connecter à InternSTB.</p>

        <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="currentPassword">Mot de passe actuel</Label>
            <Input id="currentPassword" type="password" {...passwordForm.register("currentPassword")} />
            {passwordForm.formState.errors.currentPassword && (
              <p className="text-sm text-destructive">
                {passwordForm.formState.errors.currentPassword.message}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="newPassword">Nouveau mot de passe</Label>
            <Input id="newPassword" type="password" {...passwordForm.register("newPassword")} />
            {passwordForm.formState.errors.newPassword && (
              <p className="text-sm text-destructive">{passwordForm.formState.errors.newPassword.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirmNewPassword">Confirmer le nouveau mot de passe</Label>
            <Input id="confirmNewPassword" type="password" {...passwordForm.register("confirmPassword")} />
            {passwordForm.formState.errors.confirmPassword && (
              <p className="text-sm text-destructive">
                {passwordForm.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={passwordForm.formState.isSubmitting}>
              Mettre à jour le mot de passe
            </Button>
          </div>
        </form>
      </div>

      <div className="space-y-4 rounded-lg border p-6">
        <h2 className="text-lg font-semibold">CV</h2>

        {profile?.cvFileName && (
          <div className="flex items-center justify-between rounded-md bg-secondary p-4">
            <div className="flex items-center gap-3">
              <Upload className="h-5 w-5" />
              <div>
                <p className="text-sm font-medium">{profile.cvFileName}</p>
                <p className="text-xs text-muted-foreground">Téléversé le {new Date(profile.updatedAt).toLocaleDateString()}</p>
              </div>
            </div>
            {profile.cvUrl && (
              <a href={profile.cvUrl} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-2">
                Voir
              </a>
            )}
          </div>
        )}

        <input ref={fileInputRef} type="file" accept="application/pdf" className="hidden" onChange={onFileSelected} />
        <Button
          type="button"
          variant="secondary"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadCvMutation.isPending}
        >
          {uploadCvMutation.isPending
            ? `Téléversement de ${selectedFileName ?? ""}...`
            : profile?.cvFileName
              ? "Remplacer le fichier"
              : "Téléverser le CV"}
        </Button>
        <p className="text-sm text-muted-foreground">PDF uniquement, 5 Mo maximum.</p>
      </div>

      <CropImageDialog file={pictureToCrop} onCancel={() => setPictureToCrop(null)} onCropped={onPictureCropped} />
    </div>
  );
}
