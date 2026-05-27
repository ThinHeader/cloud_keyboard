import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "key";
  active?: boolean;
  widthUnits?: number;
}

export function Button({
  children,
  className,
  variant = "primary",
  active = false,
  widthUnits,
  style,
  ...props
}: ButtonProps) {
  const variantClass = {
    primary:
      "bg-cyan-300 text-slate-950 shadow-[0_14px_34px_rgba(34,211,238,0.22)] hover:bg-cyan-200",
    secondary:
      "border border-white/10 bg-white/5 text-white hover:bg-white/10",
    key:
      "border border-slate-700 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(17,24,39,0.96))] text-slate-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-blue-300/50 hover:bg-slate-800",
  }[variant];

  return (
    <button
      className={cn(
        "inline-flex h-12 items-center justify-center rounded-2xl px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 disabled:cursor-not-allowed disabled:opacity-50",
        variantClass,
        active && variant === "key" && "border-blue-200 bg-[linear-gradient(180deg,#6d7cff,#3950cb)]",
        className,
      )}
      style={
        {
          ...(widthUnits ? { width: `${widthUnits * 3.6}rem` } : {}),
          ...style,
        } as CSSProperties
      }
      {...props}
    >
      {children}
    </button>
  );
}
