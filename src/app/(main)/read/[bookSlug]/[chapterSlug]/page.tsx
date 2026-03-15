import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getChapterBySlug } from "@/server/actions/chapters.actions";
import { checkChapterAccess } from "@/lib/premium-access";
import MarkdownRenderer from "@/components/reader/MarkdownRenderer";
import PdfReader from "@/components/reader/PdfReader";
import PremiumPaywall from "@/components/premium/PremiumPaywall";
import type { ChapterContent } from "@/types";
import Card from "@/components/ui/Card";

type ReaderPageProps = {
  params: Promise<{ bookSlug: string; chapterSlug: string }>;
};

export default async function ReaderPage({ params }: ReaderPageProps) {
  const { bookSlug, chapterSlug } = await params;
  const supabase = await createSupabaseServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const result = await getChapterBySlug(bookSlug, chapterSlug);

  if (!result.success || !result.data) notFound();

  const chapter = result.data as ChapterContent;
  const access = await checkChapterAccess(user?.id ?? null, chapter.id);
  const book = chapter.books;

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <p className="text-sm text-gray-400">Đang đọc</p>
        <h1 className="mt-1 text-2xl font-semibold text-gray-100">{chapter.title}</h1>
        <p className="mt-1 text-gray-300">Sách: <Link href={`/books/${book.slug}`} className="text-cyan-300">{book.title}</Link></p>
      </Card>

      {!access.allowed ? (
        <PremiumPaywall
          title="Chương này yêu cầu quyền truy cập premium"
          reason={access.reason || "Bạn chưa có quyền đọc chương này."}
          bookId={book.id}
          chapterId={chapter.id}
          isLoggedIn={Boolean(user)}
        />
      ) : chapter.content_markdown ? (
        <Card className="p-6">
          <MarkdownRenderer content={chapter.content_markdown} />
        </Card>
      ) : chapter.pdf_file_url ? (
        <PdfReader url={chapter.pdf_file_url} title={chapter.title} />
      ) : (
        <Card className="p-6 text-gray-300">Nội dung chương đang được cập nhật.</Card>
      )}
    </div>
  );
}
