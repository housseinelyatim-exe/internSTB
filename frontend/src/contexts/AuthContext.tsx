import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { jwtDecode } from "jwt-decode";
import * as authApi from "@/api/auth";
import { AUTH_TOKEN_KEY } from "@/api/client";
import { Role, type LoginRequest, type RegisterRequest } from "@/api/types";

const AUTH_USER_KEY = "internstb_user";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

interface DecodedToken {
  sub: string;
  exp: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (request: LoginRequest) => Promise<AuthUser>;
  register: (request: RegisterRequest) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isTokenExpired(token: string): boolean {
  try {
    const decoded = jwtDecode<DecodedToken>(token);
    return decoded.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    const storedUser = localStorage.getItem(AUTH_USER_KEY);
    if (token && storedUser && !isTokenExpired(token)) {
      setUser(JSON.parse(storedUser) as AuthUser);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
    }
    setIsLoading(false);
  }, []);

  function persistSession(token: string, authUser: AuthUser) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(authUser));
    setUser(authUser);
  }

  async function login(request: LoginRequest): Promise<AuthUser> {
    const response = await authApi.login(request);
    const { sub } = jwtDecode<DecodedToken>(response.token);
    const authUser: AuthUser = { id: sub, email: response.email, role: response.role };
    persistSession(response.token, authUser);
    return authUser;
  }

  async function register(request: RegisterRequest): Promise<AuthUser> {
    const response = await authApi.register(request);
    const { sub } = jwtDecode<DecodedToken>(response.token);
    const authUser: AuthUser = { id: sub, email: response.email, role: response.role };
    persistSession(response.token, authUser);
    return authUser;
  }

  function logout() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    setUser(null);
  }

  const value = useMemo(
    () => ({ user, isLoading, login, register, logout }),
    [user, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function homePathForRole(role: Role): string {
  switch (role) {
    case Role.Intern:
      return "/internships";
    case Role.Department:
      return "/department/projects";
    case Role.Admin:
      return "/admin/oversight";
  }
}
