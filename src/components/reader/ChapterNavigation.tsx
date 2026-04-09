import Link from "next/link";
import { ChevronLeft, ChevronRight, Lock, PartyPopper } from "lucide-react";
import Card from "@/components/ui/Card";
import type { AdjacentChapter } from "@/server/actions/chapters.actions";

type ChapterNavigationProps = {
  bookSlug: string;
  prev: AdjacentChapter | null;
  next: AdjacentChapter | null;
};

export default function ChapterNavigation({
  bookSlug,
  prev,
  next,
}: ChapterNavigationProps) {
  const showLockOnNext = next && next.is_premium && !next.is_free_preview;

  return (
    <Card className="mt-8 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Previous */}
        <div className="flex-1">
          {prev ? (
            <Link
              href={`/read/${bookSlug}/${prev.slug}`}
              aria-label="Chương trước"
              className="group inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-200 transition hover:border-violet-400/50"
            >
              <ChevronLeft className="h-4 w-4 transition group-hover:-translate-x-0.5" />
              <div className="text-left">
                <p className="text-xs text-gray-400">Chương trước</p>
                <p className="font-medium text-gray-100 line-clamp-1">{prev.title}</p>
              </div>
            </Link>
          ) : (
            <div />
          )}
        </div>

        {/* Next or Completion */}
        <div className="flex-1 text-right">
          {next ? (
            <Link
              href={`/read/${bookSlug}/${next.slug}`}
              aria-label="Chương tiếp theo"
              className="group inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-200 transition hover:border-violet-400/50"
            >
              <div className="text-right">
                <p className="text-xs text-gray-400">
                  Chương tiếp theo
                  {showLockOnNext && (
                    <span className="ml-1.5 inline-flex items-center gap-1 text-amber-300">
                      <Lock className="inline h-3 w-3" />
                      <span>Premium — cần mua để đọc</span>
                    </span>
                  )}
                </p>
                <p className="font-medium text-gray-100 line-clamp-1">{next.title}</p>
              </div>
              <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
              <PartyPopper className="h-5 w-5" />
              <span>Bạn đã đọc hết sách này!</span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
