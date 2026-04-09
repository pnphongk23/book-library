import { redirect } from "next/navigation";
import { getBookById } from "@/server/actions/books.actions";
import { getChaptersByBookId } from "@/server/actions/chapters.actions";
import ChapterForm from "@/components/admin/ChapterForm";

type NewChapterPageProps = {
  params: Promise<{ bookId: string }>;
};

export default async function NewChapterPage({ params }: NewChapterPageProps) {
  const { bookId } = await params;

  const bookResult = await getBookById(bookId);
  if (!bookResult.success) redirect("/admin/books");
  const book = bookResult.data;

  const chaptersResult = await getChaptersByBookId(bookId);
  const chapters = chaptersResult.success ? chaptersResult.data : [];
  const maxOrder = chapters.length > 0 ? Math.max(...chapters.map((c: any) => c.chapter_order ?? 0)) : 0;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Thêm chương mới</h1>
      <p className="text-gray-400">Sách: {book.title}</p>
      <ChapterForm
        bookId={bookId}
        bookPremiumMode={book.premium_mode as "FREE" | "PREMIUM"}
        nextChapterOrder={maxOrder + 1}
      />
    </div>
  );
}
