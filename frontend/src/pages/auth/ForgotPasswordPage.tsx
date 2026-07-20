import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import * as authApi from "@/api/auth";
import { getApiErrorMessage } from "@/api/client";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  email: z.string().min(1, "L'e-mail est requis").email("Saisissez un e-mail valide"),
});

type ForgotPasswordForm = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<ForgotPasswordForm>({ resolver: zodResolver(schema) });

  async function onSubmit(values: ForgotPasswordForm) {
    try {
      await authApi.forgotPassword(values);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Une erreur s'est produite. Veuillez réessayer."));
      throw error;
    }
  }

  return (
    <AuthLayout>
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Mot de passe oublié ?</h1>
        <p className="text-sm text-muted-foreground">
          Saisissez l'e-mail associé à votre compte et nous vous enverrons un lien pour réinitialiser votre mot de passe.
        </p>

        {isSubmitSuccessful ? (
          <p className="rounded-md bg-secondary p-4 text-sm">
            Si cet e-mail existe, un lien de réinitialisation a été envoyé. Vérifiez votre boîte de réception.
          </p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" placeholder="vous@example.com" {...register("email")} />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Envoi..." : "Envoyer le lien de réinitialisation"}
            </Button>
          </form>
        )}

        <p className="text-center text-sm text-muted-foreground">
          Vous vous souvenez de votre mot de passe ?{" "}
          <Link to="/login" className="underline underline-offset-2">
            Se connecter
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
