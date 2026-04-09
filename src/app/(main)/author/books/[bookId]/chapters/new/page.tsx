import { redirect } from "next/navigation";
import { getBookById } from "@/server/actions/books.actions";
import { getChaptersByBookId } from "@/server/actions/chapters.actions";
import AuthorChapterForm from "@/components/author/AuthorChapterForm";

type Props = { params: Promise<{ bookId: string }> };

export default async function AuthorChapterNewPage({ params }: Props) {
  const { bookId } = await params;
  const bookResult = await getBookById(bookId);
  if (!bookResult.success) redirect("/author/books");

  const book = bookResult.data;
  const chaptersResult = await getChaptersByBookId(bookId);
  const chapters = chaptersResult.success ? chaptersResult.data : [];
  const maxOrder = chapters.length > 0 ? Math.max(...chapters.map((c: any) => c.chapter_order ?? 0)) : 0;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Thêm chương mới</h1>
      <p className="text-gray-400">Sách: {book.title}</p>
      <AuthorChapterForm
        bookId={bookId}
        bookPremiumMode={book.premium_mode as "FREE" | "PREMIUM"}
        nextChapterOrder={maxOrder + 1}
      />
    </div>
  );
}
