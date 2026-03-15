import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

type StatsCardProps = {
  icon: LucideIcon;
  label: string;
  value: string | number;
  className?: string;
};

export function StatsCard({ icon: Icon, label, value, className }: StatsCardProps) {
  return (
    <div
      className={cn(
        "glass rounded-2xl border border-white/10 bg-gray-900/50 p-5 backdrop-blur-xl",
        "hover:border-violet-400/50 hover:shadow-[0_0_30px_rgba(139,92,246,0.25)] transition",
        className,
      )}
    >
      <div className="mb-3 inline-flex rounded-xl bg-violet-500/20 p-2 text-violet-300">
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-sm text-gray-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-gray-100">{value}</p>
    </div>
  );
}

export default StatsCard;
