import { notFound } from "next/navigation";
import { getChapterForReading } from "@/server/actions/chapters.actions";
import { getUserProfile } from "@/server/actions/users.actions";
import { checkChapterAccess } from "@/lib/premium-access";
import MarkdownRenderer from "@/components/reader/MarkdownRenderer";
import PdfReader from "@/components/reader/PdfReader";
import Card from "@/components/ui/Card";
import ReaderTopBar from "@/components/reader/ReaderTopBar";
import AccessGateBanner from "@/components/premium/AccessGateBanner";
import SaveProgressButton from "./save-progress-button";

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

  return (
    <div className="space-y-6">
      <ReaderTopBar
        chapterTitle={chapter.title}
        bookTitle={book.title}
        bookSlug={book.slug}
        progressPercent={0}
      />

      {!access.allowed ? (
        <AccessGateBanner
          reason={access.reason || "Bạn chưa có quyền đọc chương này."}
          bookId={book.id}
          chapterId={chapter.id}
          isLoggedIn={Boolean(userId)}
        />
      ) : chapter.content_markdown ? (
        <>
          <Card className="p-6">
            <MarkdownRenderer content={chapter.content_markdown} />
          </Card>
          {userId ? (
            <div className="flex justify-end">
              <SaveProgressButton bookId={book.id} chapterId={chapter.id} defaultPercent={100} />
            </div>
          ) : null}
        </>
      ) : chapter.pdf_file_url ? (
        <>
          <PdfReader url={chapter.pdf_file_url} title={chapter.title} />
          {userId ? (
            <div className="flex justify-end">
              <SaveProgressButton bookId={book.id} chapterId={chapter.id} defaultPercent={100} />
            </div>
          ) : null}
        </>
      ) : (
        <Card className="p-6 text-gray-300">Nội dung chương đang được cập nhật.</Card>
      )}
    </div>
  );
}
