import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import * as usersApi from "@/api/users";
import { getApiErrorMessage } from "@/api/client";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const roleLabelsByName: Record<string, string> = {
  Admin: "Administrateur",
  Department: "Département",
  Intern: "Stagiaire",
};

export function ManageAccountsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Gérer les comptes</h1>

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
    </div>
  );
}
