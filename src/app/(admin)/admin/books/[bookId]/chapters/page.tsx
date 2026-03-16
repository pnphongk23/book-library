import Link from "next/link";
import { Plus, Edit, Trash2 } from "lucide-react";
import { getBookWithChaptersList, deleteChapter } from "@/server/actions/chapters.actions";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";

type BookChaptersPageProps = {
  params: Promise<{ bookId: string }>;
};

export default async function BookChaptersPage({ params }: BookChaptersPageProps) {
  const { bookId } = await params;

  const result = await getBookWithChaptersList(bookId);

  if (!result.success) {
    return <Card className="p-4">{result.error}</Card>;
  }

  const { book, chapters } = result.data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Quản lý chương</h1>
          <p className="text-gray-400">Sách: {book.title}</p>
        </div>
        <Button href={`/admin/books/${book.id}/chapters/new`} icon={<Plus className="h-4 w-4" />}>
          Thêm chương
        </Button>
      </div>

      <div className="space-y-3">
        {chapters.length === 0 ? (
          <Card className="p-4 text-gray-300">Chưa có chương nào.</Card>
        ) : (
          chapters.map((chapter) => (
            <Card key={chapter.id} className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-gray-100">Chương {chapter.chapter_order}: {chapter.title}</p>
                  <p className="mt-1 text-sm text-gray-400">Slug: {chapter.slug}</p>
                  <div className="mt-2 flex gap-2">
                    {chapter.is_published ? <Badge variant="published">Đã xuất bản</Badge> : <Badge variant="draft">Bản nháp</Badge>}
                    {chapter.is_free_preview ? <Badge variant="free">Xem trước</Badge> : null}
                    {chapter.is_premium ? <Badge variant="premium">Premium</Badge> : null}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/books/${book.id}/chapters/${chapter.id}/edit`}
                    className="rounded-lg border border-white/10 p-2 text-gray-300 hover:border-violet-400/50"
                  >
                    <Edit className="h-4 w-4" />
                  </Link>
                  <form
                    action={async () => {
                      "use server";
                      await deleteChapter(chapter.id);
                    }}
                  >
                    <button className="rounded-lg border border-red-500/40 p-2 text-red-300 hover:bg-red-500/10">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
