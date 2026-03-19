import { cn } from "@/lib/utils";

type ProgressBarProps = {
  percent: number;
  className?: string;
};

export default function ProgressBar({ percent, className }: ProgressBarProps) {
  const safePercent = Math.max(0, Math.min(100, percent));

  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-gray-800", className)}>
      <div
        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-[width]"
        style={{ width: `${safePercent}%` }}
      />
    </div>
  );
}
