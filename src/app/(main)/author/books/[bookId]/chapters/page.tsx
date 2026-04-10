import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { getBookById } from "@/server/actions/books.actions";
import { getChaptersByBookId, deleteChapter } from "@/server/actions/chapters.actions";
import PublishToggle from "@/components/author/PublishToggle";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

type Props = { params: Promise<{ bookId: string }> };

export default async function AuthorChaptersPage({ params }: Props) {
  const { bookId } = await params;

  const bookResult = await getBookById(bookId);
  if (!bookResult.success) {
    redirect("/author/books");
  }
  const book = bookResult.data;

  const chaptersResult = await getChaptersByBookId(bookId);
  const chapters = chaptersResult.success ? chaptersResult.data : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Quản lý chương</h1>
          <p className="mt-1 text-gray-400">{book.title}</p>
        </div>
        <Button href={`/author/books/${bookId}/chapters/new`} variant="primary">
          <Plus className="mr-1 h-4 w-4" /> Thêm chương mới
        </Button>
      </div>

      <PublishToggle bookId={bookId} isPublished={book.is_published} />

      {chapters.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-gray-400">Sách chưa có chương nào.</p>
          <Button href={`/author/books/${bookId}/chapters/new`} variant="secondary" className="mt-4">
            Thêm chương đầu tiên
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {chapters.map((chapter: any) => (
            <Card key={chapter.id} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-700 text-sm font-bold text-gray-300">
                    {chapter.chapter_order}
                  </span>
                  <div>
                    <p className="font-medium text-white">{chapter.title}</p>
                    <div className="mt-1 flex gap-2">
                      {chapter.is_free_preview && (
                        <Badge variant="success">Free Preview</Badge>
                      )}
                      {!chapter.is_free_preview && (
                        <Badge variant="warning">Premium</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/author/books/${bookId}/chapters/${chapter.id}/edit`}
                    className="flex items-center gap-1 rounded px-3 py-1.5 text-sm text-gray-300 hover:bg-gray-700 hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Chỉnh sửa
                  </Link>
                  <form>
                    <input type="hidden" name="chapterId" value={chapter.id} />
                    <button
                      type="submit"
                      formAction={async () => {
                        "use server";
                        await deleteChapter(chapter.id);
                      }}
                      className="flex items-center gap-1 rounded px-3 py-1.5 text-sm text-red-400 hover:bg-red-900/20 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa
                    </button>
                  </form>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
