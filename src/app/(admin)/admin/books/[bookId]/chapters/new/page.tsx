import ChapterForm from "@/components/admin/ChapterForm";
import { getChaptersByBookId } from "@/server/actions/chapters.actions";

type NewChapterPageProps = {
  params: Promise<{ bookId: string }>;
};

export default async function NewChapterPage({ params }: NewChapterPageProps) {
  const { bookId } = await params;
  const chaptersResult = await getChaptersByBookId(bookId);
  const nextChapterOrder =
    chaptersResult.success && chaptersResult.data.length > 0
      ? Math.max(...chaptersResult.data.map((chapter) => chapter.chapter_order)) + 1
      : 1;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Thêm chương mới</h1>
      <ChapterForm bookId={bookId} initialValues={{ chapterOrder: nextChapterOrder }} />
    </div>
  );
}
