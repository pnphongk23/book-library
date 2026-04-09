import Link from "next/link";
import { BookOpen } from "lucide-react";
import ProgressChip from "@/components/ui/ProgressChip";
import type { BookProgress } from "@/server/actions/reading-progress.actions";

type ContinueReadingBadgeProps = {
  bookSlug: string;
  progress: BookProgress | null;
};

export default function ContinueReadingBadge({
  bookSlug,
  progress,
}: ContinueReadingBadgeProps) {
  if (!progress) return null;

  return (
    <Link
      href={`/read/${bookSlug}/${progress.chapterSlug}`}
      className="flex items-center gap-3 rounded-2xl border border-cyan-400/30 bg-cyan-500/10 p-4 transition hover:border-cyan-400/50 hover:bg-cyan-500/15"
    >
      <BookOpen className="h-5 w-5 shrink-0 text-cyan-300" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-cyan-200">Tiếp tục đọc</p>
        <p className="truncate text-sm text-gray-300">{progress.chapterTitle}</p>
      </div>
      <ProgressChip percent={progress.percent} />
    </Link>
  );
}
