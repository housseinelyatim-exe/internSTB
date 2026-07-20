import { NavLink, useNavigate } from "react-router-dom";
import { ChevronDown, LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Role } from "@/api/types";
import { Logo } from "@/components/Logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
    { label: "Browse Internships", to: "/internships" },
    { label: "Recommendations", to: "/recommendations" },
    { label: "My Applications", to: "/applications/mine" },
    { label: "Profile", to: "/profile" },
  ],
  [Role.Department]: [
    { label: "My Projects", to: "/department/projects" },
    { label: "Post a Project", to: "/department/projects/new" },
    { label: "Applications", to: "/department/applications" },
  ],
  [Role.Admin]: [
    { label: "Oversight", to: "/admin/oversight" },
    { label: "Accounts", to: "/admin/accounts" },
  ],
};

export function AppHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const navItems = NAV_ITEMS[user.role];
  const initial = user.email.charAt(0).toUpperCase();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <header className="flex items-center justify-between border-b px-8 py-3">
      <div className="flex items-center gap-3">
        <Logo />
        {user.role === Role.Admin && (
          <span className="text-sm font-medium text-muted-foreground">Admin</span>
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
          <Avatar className="h-9 w-9">
            <AvatarFallback>{initial}</AvatarFallback>
          </Avatar>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel className="font-normal text-muted-foreground">{user.email}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
