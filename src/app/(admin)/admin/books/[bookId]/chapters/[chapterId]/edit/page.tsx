import { notFound } from "next/navigation";
import { getBookById } from "@/server/actions/books.actions";
import { getChapterById, getChaptersByBookId } from "@/server/actions/chapters.actions";
import ChapterForm from "@/components/admin/ChapterForm";

type EditChapterPageProps = {
  params: Promise<{ bookId: string; chapterId: string }>;
};

export default async function EditChapterPage({ params }: EditChapterPageProps) {
  const { bookId, chapterId } = await params;

  const bookResult = await getBookById(bookId);
  if (!bookResult.success) notFound();
  const book = bookResult.data;

  const result = await getChapterById(bookId, chapterId);
  if (!result.success) notFound();
  const chapter = result.data;

  const chaptersResult = await getChaptersByBookId(bookId);
  const chapters = chaptersResult.success ? chaptersResult.data : [];
  const maxOrder = chapters.length > 0 ? Math.max(...chapters.map((c: any) => c.chapter_order ?? 0)) : 0;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Chỉnh sửa chương</h1>
      <p className="text-gray-400">Sách: {book.title}</p>
      <ChapterForm
        bookId={bookId}
        bookPremiumMode={book.premium_mode as "FREE" | "PREMIUM"}
        nextChapterOrder={maxOrder + 1}
        initialValues={{
          id: chapter.id,
          title: chapter.title,
          chapterOrder: chapter.chapter_order,
          contentMarkdown: chapter.content_markdown ?? "",
          pdfFileUrl: chapter.pdf_file_url ?? "",
          isFreePreview: chapter.is_free_preview,
        }}
      />
    </div>
  );
}
