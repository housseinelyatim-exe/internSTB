import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function ManageAccountsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Manage Accounts</h1>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Backend endpoint needed</AlertTitle>
        <AlertDescription>
          Identity.Service currently only exposes <code>GET /api/users/{"{id}"}</code> (look up one user by
          ID) — there's no endpoint to list all accounts or to suspend/activate one. This page is wired up
          and ready to go the moment a <code>GET /api/users</code> (list) and a suspend/activate endpoint
          exist on the backend.
        </AlertDescription>
      </Alert>
    </div>
  );
}
