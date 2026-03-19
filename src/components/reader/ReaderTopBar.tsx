import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import Card from "@/components/ui/Card";
import ProgressChip from "@/components/ui/ProgressChip";

type ReaderTopBarProps = {
  chapterTitle: string;
  bookTitle: string;
  bookSlug: string;
  progressPercent: number;
};

export default function ReaderTopBar({
  chapterTitle,
  bookTitle,
  bookSlug,
  progressPercent,
}: ReaderTopBarProps) {
  return (
    <Card className="border-violet-400/30 bg-gray-900/70 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm text-violet-200">Đang đọc</p>
          <h1 className="text-2xl font-semibold text-gray-100">{chapterTitle}</h1>
          <p className="text-sm text-gray-300">
            Sách: <Link href={`/books/${bookSlug}`} className="text-cyan-300 hover:text-cyan-200">{bookTitle}</Link>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ProgressChip percent={progressPercent} />
          <Link
            href={`/books/${bookSlug}`}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-gray-200 transition hover:border-violet-400/50"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại sách
          </Link>
          <Link
            href="/library"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-gray-200 transition hover:border-violet-400/50"
          >
            <BookOpen className="h-4 w-4" />
            Thư viện
          </Link>
        </div>
      </div>
    </Card>
  );
}
