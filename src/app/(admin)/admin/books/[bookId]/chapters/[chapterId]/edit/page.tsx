import { notFound } from "next/navigation";
import { getChapterById } from "@/server/actions/chapters.actions";
import ChapterForm from "@/components/admin/ChapterForm";

type EditChapterPageProps = {
  params: Promise<{ bookId: string; chapterId: string }>;
};

export default async function EditChapterPage({ params }: EditChapterPageProps) {
  const { bookId, chapterId } = await params;
  const result = await getChapterById(chapterId, bookId);

  if (!result.success || !result.data) notFound();

  const chapter = result.data;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Chỉnh sửa chương</h1>
      <ChapterForm
        bookId={bookId}
        initialValues={{
          id: chapter.id,
          title: chapter.title,
          slug: chapter.slug,
          chapterOrder: chapter.chapter_order,
          contentMarkdown: chapter.content_markdown ?? "",
          pdfFileUrl: chapter.pdf_file_url ?? "",
          isFreePreview: chapter.is_free_preview,
          isPremium: chapter.is_premium,
        }}
      />
    </div>
  );
}
