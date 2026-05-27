import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  children: ReactNode;
  variant?: "cyan" | "blue" | "slate";
  className?: string;
}

export function Badge({ children, variant = "cyan", className }: BadgeProps) {
  const variantClass = {
    cyan: "bg-cyan-300/12 text-cyan-200",
    blue: "bg-blue-400/12 text-blue-200",
    slate: "bg-white/6 text-slate-300",
  }[variant];

  return (
    <span className={cn("inline-flex rounded-full px-3 py-1 text-xs font-medium", variantClass, className)}>
      {children}
    </span>
  );
}
