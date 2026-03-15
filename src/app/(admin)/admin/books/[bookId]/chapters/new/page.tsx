import ChapterForm from "@/components/admin/ChapterForm";

type NewChapterPageProps = {
  params: Promise<{ bookId: string }>;
};

export default async function NewChapterPage({ params }: NewChapterPageProps) {
  const { bookId } = await params;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Thêm chương mới</h1>
      <ChapterForm bookId={bookId} />
    </div>
  );
}
