import { redirect } from "next/navigation";
import { getBookById } from "@/server/actions/books.actions";
import { getChapterById } from "@/server/actions/chapters.actions";
import AuthorChapterForm from "@/components/author/AuthorChapterForm";

type Props = { params: Promise<{ bookId: string; chapterId: string }> };

export default async function AuthorChapterEditPage({ params }: Props) {
  const { bookId, chapterId } = await params;

  const bookResult = await getBookById(bookId);
  if (!bookResult.success) redirect("/author/books");
  const book = bookResult.data;

  const chapterResult = await getChapterById(bookId, chapterId);
  if (!chapterResult.success) redirect(`/author/books/${bookId}/chapters`);
  const chapter = chapterResult.data;

  const chaptersResult = await (await import("@/server/actions/chapters.actions")).getChaptersByBookId(bookId);
  const chapters = chaptersResult.success ? chaptersResult.data : [];
  const maxOrder = chapters.length > 0 ? Math.max(...chapters.map((c: any) => c.chapter_order ?? 0)) : 0;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Chỉnh sửa chương</h1>
      <p className="text-gray-400">Sách: {book.title}</p>
      <AuthorChapterForm
        bookId={bookId}
        bookPremiumMode={book.premium_mode as "FREE" | "PREMIUM"}
        nextChapterOrder={maxOrder + 1}
        initialValues={{
          id: chapter.id,
          title: chapter.title,
          chapterOrder: chapter.chapter_order,
          contentMarkdown: chapter.content_markdown ?? undefined,
          pdfFileUrl: chapter.pdf_file_url ?? undefined,
          isFreePreview: chapter.is_free_preview,
        }}
      />
    </div>
  );
}
