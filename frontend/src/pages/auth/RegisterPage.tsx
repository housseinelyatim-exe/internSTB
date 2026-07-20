import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth, homePathForRole } from "@/contexts/AuthContext";
import { getApiErrorMessage } from "@/api/client";
import { Role } from "@/api/types";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Controller } from "react-hook-form";

const registerSchema = z
  .object({
    email: z.string().min(1, "L'e-mail est requis").email("Saisissez un e-mail valide"),
    password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères"),
    confirmPassword: z.string().min(1, "Veuillez confirmer votre mot de passe"),
    role: z.union([z.literal(Role.Intern), z.literal(Role.Department)]),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: Role.Intern },
  });

  async function onSubmit(values: RegisterForm) {
    try {
      const user = await registerUser({
        email: values.email,
        password: values.password,
        role: values.role,
      });
      navigate(homePathForRole(user.role), { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Impossible de créer votre compte."));
    }
  }

  return (
    <AuthLayout>
      <div className="space-y-4">
          <h1 className="text-2xl font-semibold">Créez votre compte</h1>
          <p className="text-sm text-muted-foreground">
            Inscrivez-vous en tant que Stagiaire pour trouver des projets, ou en tant que Département pour en publier.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="role">Je suis un(e)</Label>
              <Controller
                control={control}
                name="role"
                render={({ field }) => (
                  <Select
                    value={String(field.value)}
                    onValueChange={(value) => field.onChange(Number(value) as Role)}
                  >
                    <SelectTrigger id="role" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={String(Role.Intern)}>Stagiaire</SelectItem>
                      <SelectItem value={String(Role.Department)}>Département</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" placeholder="vous@example.com" {...register("email")} />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Mot de passe</Label>
              <Input id="password" type="password" {...register("password")} />
              {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
              <Input id="confirmPassword" type="password" {...register("confirmPassword")} />
              {errors.confirmPassword && (
                <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Création du compte..." : "Créer le compte"}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Vous avez déjà un compte ?{" "}
            <Link to="/login" className="underline underline-offset-2">
              Se connecter
            </Link>
          </p>
      </div>
    </AuthLayout>
  );
}
