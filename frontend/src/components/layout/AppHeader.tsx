import { NavLink, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import * as profileApi from "@/api/profile";
import { Role } from "@/api/types";
import { Logo } from "@/components/Logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { UserAvatar } from "@/components/UserAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  to: string;
}

const NAV_ITEMS: Record<Role, NavItem[]> = {
  [Role.Intern]: [
    { label: "Parcourir les stages", to: "/internships" },
    { label: "Recommandations", to: "/recommendations" },
    { label: "Mes candidatures", to: "/applications/mine" },
    { label: "Profil", to: "/profile" },
  ],
  [Role.Department]: [
    { label: "Mes projets", to: "/department/projects" },
    { label: "Publier un projet", to: "/department/projects/new" },
    { label: "Candidatures", to: "/department/applications" },
  ],
  [Role.Admin]: [
    { label: "Supervision", to: "/admin/oversight" },
    { label: "Comptes", to: "/admin/accounts" },
  ],
};

export function AppHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const { data: profile } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: profileApi.getMyProfile,
    enabled: user?.role === Role.Intern,
  });

  if (!user) return null;

  const navItems = NAV_ITEMS[user.role];
  const initial = user.email.charAt(0).toUpperCase();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b bg-background/80 px-8 py-3 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <Logo />
        {user.role === Role.Admin && (
          <span className="text-sm font-medium text-muted-foreground">Administrateur</span>
        )}
      </div>

      <nav className="flex items-center gap-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                "rounded-full px-4 py-2 text-sm transition-colors",
                isActive
                  ? "bg-secondary font-medium text-foreground"
                  : "text-muted-foreground hover:bg-secondary/60",
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-1 outline-none">
          {user.role === Role.Intern ? (
            <UserAvatar pictureUrl={profile?.profilePictureUrl} gender={profile?.gender} className="h-9 w-9" />
          ) : (
            <Avatar className="h-9 w-9">
              <AvatarFallback>{initial}</AvatarFallback>
            </Avatar>
          )}
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel className="font-normal text-muted-foreground">{user.email}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Déconnexion
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
