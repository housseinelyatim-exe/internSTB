import stbLogo from "@/assets/stb-logo.png";

export function Logo({ className }: { className?: string }) {
  return <img src={stbLogo} alt="STB Bank" className={className ?? "h-8 w-auto"} />;
}
