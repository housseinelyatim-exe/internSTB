import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import * as usersApi from "@/api/users";
import { getApiErrorMessage } from "@/api/client";
import { useAuth } from "@/contexts/AuthContext";
import { Role } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const roleLabelsByName: Record<string, string> = {
  Admin: "Administrateur",
  Department: "Département",
  Intern: "Stagiaire",
};

const createAccountSchema = z.object({
  email: z.string().min(1, "L'e-mail est requis").email("Saisissez un e-mail valide"),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères"),
  role: z.union([z.literal(Role.Department), z.literal(Role.Admin)]),
});

type CreateAccountForm = z.infer<typeof createAccountSchema>;

export function ManageAccountsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { data: users, isLoading } = useQuery({
    queryKey: ["users", "all"],
    queryFn: usersApi.getAllUsers,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => usersApi.setUserStatus(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users", "all"] });
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Impossible de mettre à jour ce compte.")),
  });

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateAccountForm>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: { email: "", password: "", role: Role.Department },
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateAccountForm) => usersApi.createAccount(values.email, values.password, values.role),
    onSuccess: () => {
      toast.success("Compte créé.");
      queryClient.invalidateQueries({ queryKey: ["users", "all"] });
      setIsCreateOpen(false);
      reset();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Impossible de créer ce compte.")),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Gérer les comptes</h1>
        <Button onClick={() => setIsCreateOpen(true)}>+ Créer un compte</Button>
      </div>

      {isLoading && <p className="text-muted-foreground">Chargement des comptes...</p>}

      {users && users.length > 0 && (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>E-mail</TableHead>
                <TableHead>Rôle</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((account) => {
                const isSelf = account.id === user?.id;
                return (
                  <TableRow key={account.id}>
                    <TableCell className="font-medium">{account.email}</TableCell>
                    <TableCell className="text-muted-foreground">{roleLabelsByName[account.role] ?? account.role}</TableCell>
                    <TableCell>
                      <Badge variant={account.isActive ? "secondary" : "outline"}>
                        {account.isActive ? "Actif" : "Suspendu"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {isSelf ? (
                        <span className="text-sm text-muted-foreground">C'est vous</span>
                      ) : (
                        <Button
                          size="sm"
                          variant={account.isActive ? "secondary" : "default"}
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({ id: account.id, isActive: !account.isActive })
                          }
                        >
                          {account.isActive ? "Suspendre" : "Activer"}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog
        open={isCreateOpen}
        onOpenChange={(open) => {
          setIsCreateOpen(open);
          if (!open) reset();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer un compte</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={handleSubmit((values) => createMutation.mutate(values))}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="role">Rôle</Label>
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
                      <SelectItem value={String(Role.Department)}>Département</SelectItem>
                      <SelectItem value={String(Role.Admin)}>Administrateur</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" placeholder="departement@stb.tn" {...register("email")} />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Mot de passe</Label>
              <Input id="password" type="password" {...register("password")} />
              {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
            </div>

            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={isSubmitting || createMutation.isPending}>
                {createMutation.isPending ? "Création..." : "Créer le compte"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
