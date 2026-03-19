import { cn } from "@/lib/utils";

type ProgressChipProps = {
  percent: number;
  className?: string;
};

export default function ProgressChip({ percent, className }: ProgressChipProps) {
  const safePercent = Math.max(0, Math.min(100, Math.round(percent)));
  const tone =
    safePercent >= 100
      ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
      : safePercent >= 50
        ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-200"
        : "border-violet-400/50 bg-violet-500/20 text-violet-200";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
        tone,
        className,
      )}
    >
      {safePercent}%
    </span>
  );
}
