import { notFound } from "next/navigation";
import { getChapterForReading, getAdjacentChapters } from "@/server/actions/chapters.actions";
import { getUserProfile } from "@/server/actions/users.actions";
import { checkChapterAccess } from "@/lib/premium-access";
import AccessGateBanner from "@/components/premium/AccessGateBanner";
import { getChapterReadingProgress } from "@/server/actions/reading-progress.actions";
import ReaderRuntime from "./reader-runtime";

type ReaderPageProps = {
  params: Promise<{ bookSlug: string; chapterSlug: string }>;
};

export default async function ReaderPage({ params }: ReaderPageProps) {
  const { bookSlug, chapterSlug } = await params;

  const result = await getChapterForReading(bookSlug, chapterSlug);
  if (!result.success) notFound();

  const chapter = result.data;
  const profileResult = await getUserProfile();
  const userId = profileResult.success ? profileResult.data.id : null;
  const access = await checkChapterAccess(userId, chapter.id);
  const book = chapter.books;

  const progressResult = userId
    ? await getChapterReadingProgress({
        bookId: book.id,
        chapterId: chapter.id,
      })
    : { success: true as const, data: null };

  const initialPercent =
    progressResult.success && progressResult.data ? Math.max(0, Math.min(100, progressResult.data.percent)) : 0;

  const adjacentResult = await getAdjacentChapters(book.id, chapter.chapter_order);
  const adjacentChapters = adjacentResult.success ? adjacentResult.data : { prev: null, next: null };

  return !access.allowed ? (
    <AccessGateBanner
      reason={access.reason || "Bạn chưa có quyền đọc chương này."}
      bookId={book.id}
      chapterId={chapter.id}
      isLoggedIn={Boolean(userId)}
    />
  ) : (
    <ReaderRuntime
      chapterTitle={chapter.title}
      bookTitle={book.title}
      bookSlug={book.slug}
      bookId={book.id}
      chapterId={chapter.id}
      contentMarkdown={chapter.content_markdown}
      pdfFileUrl={chapter.pdf_file_url}
      initialPercent={initialPercent}
      isLoggedIn={Boolean(userId)}
      prevChapter={adjacentChapters.prev}
      nextChapter={adjacentChapters.next}
    />
  );
}
