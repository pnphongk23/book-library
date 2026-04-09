import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

type BadgeVariant = "default" | "premium" | "free" | "draft" | "published" | "success" | "warning";

type BadgeProps = {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
};

const variantMap: Record<BadgeVariant, string> = {
  default: "bg-violet-500/20 text-violet-200 border-violet-400/40",
  premium: "bg-amber-500/20 text-amber-200 border-amber-400/40",
  free: "bg-green-500/20 text-green-200 border-green-400/40",
  draft: "bg-gray-500/20 text-gray-200 border-gray-400/40",
  published: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
  success: "bg-green-500/20 text-green-200 border-green-400/40",
  warning: "bg-amber-500/20 text-amber-200 border-amber-400/40",
};

export function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
        variantMap[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export default Badge;
