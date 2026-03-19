import Link from "next/link";
import Card from "@/components/ui/Card";
import ProgressChip from "@/components/ui/ProgressChip";
import ProgressBar from "@/components/ui/ProgressBar";
import type { UserReadingProgress } from "@/types";

type HistoryListItemProps = {
  item: UserReadingProgress;
};

export default function HistoryListItem({ item }: HistoryListItemProps) {
  const bookSlug = item.books?.slug;
  const chapterSlug = item.chapters?.slug;
  const readHref = bookSlug && chapterSlug ? `/read/${bookSlug}/${chapterSlug}` : null;

  return (
    <Card className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-gray-100">{item.books?.title ?? "Sách"}</p>
        <p className="truncate text-sm text-gray-400">
          Chương: {item.chapters?.title ?? "—"}
        </p>
        <p className="mt-1 text-xs text-gray-500">
          {new Date(item.last_read_at).toLocaleDateString("vi-VN")}
        </p>
      </div>

      <div className="w-full space-y-2 md:w-48">
        <div className="flex items-center justify-between">
          <ProgressChip percent={item.percent} />
          {readHref ? (
            <Link href={readHref} className="text-sm text-cyan-300 hover:text-cyan-200">
              Tiếp tục đọc
            </Link>
          ) : null}
        </div>
        <ProgressBar percent={item.percent} />
      </div>
    </Card>
  );
}
