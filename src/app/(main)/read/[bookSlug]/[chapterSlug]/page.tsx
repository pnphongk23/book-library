import { notFound } from "next/navigation";
import { getChapterForReading, getAdjacentChapters } from "@/server/actions/chapters.actions";
import { getChapterReadingProgress } from "@/server/actions/reading-progress.actions";
import { getUserProfile } from "@/server/actions/users.actions";
import { checkChapterAccess } from "@/lib/premium-access";
import AccessGateBanner from "@/components/premium/AccessGateBanner";
import ReaderRuntime from "./reader-runtime";
import { createSupabaseServer } from "@/lib/supabase/server";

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

  // Count free preview chapters for paywall info
  let freePreviewCount = 0;
  if (!access.allowed) {
    const supabase = await createSupabaseServer();
    const { count } = await supabase
      .from("chapters")
      .select("id", { count: "exact", head: true })
      .eq("book_id", book.id)
      .eq("is_free_preview", true)
      .eq("is_published", true);
    freePreviewCount = count ?? 0;
  }

  // Fetch adjacent chapters and reading progress in parallel
  const [adjacentResult, progressResult] = await Promise.all([
    getAdjacentChapters(book.id, chapter.chapter_order),
    userId
      ? getChapterReadingProgress({ bookId: book.id, chapterId: chapter.id })
      : Promise.resolve({ success: true as const, data: null }),
  ]);

  return (
    <div className="space-y-6">
      {!access.allowed ? (
        <AccessGateBanner
          reason={access.reason}
          bookId={book.id}
          bookTitle={book.title}
          bookDescription={null}
          priceCents={book.is_premium ? (book as unknown as { book_price_cents: number | null }).book_price_cents ?? 0 : 0}
          freePreviewCount={freePreviewCount}
          isLoggedIn={Boolean(userId)}
          currentPath={`/read/${bookSlug}/${chapterSlug}`}
        />
      ) : (
        <ReaderRuntime
          chapterTitle={chapter.title}
          bookTitle={book.title}
          bookSlug={bookSlug}
          bookId={book.id}
          chapterId={chapter.id}
          contentMarkdown={chapter.content_markdown}
          pdfFileUrl={chapter.pdf_file_url}
          initialPercent={progressResult.success && progressResult.data ? progressResult.data.percent : 0}
          isLoggedIn={Boolean(userId)}
          prevChapter={adjacentResult.success ? adjacentResult.data.prev : null}
          nextChapter={adjacentResult.success ? adjacentResult.data.next : null}
        />
      )}
    </div>
  );
}
