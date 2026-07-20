import type { ReactNode } from "react";
import stbBanner from "@/assets/stb-banner.jpeg";
import { Logo } from "@/components/Logo";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="flex flex-col">
        <header className="px-8 py-6">
          <Logo />
        </header>
        <div className="flex flex-1 items-center justify-center px-4 pb-16">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>

      <div className="relative hidden md:block">
        <img src={stbBanner} alt="STB Bank headquarters" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-primary/20" />
      </div>
    </div>
  );
}
