import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus, Pencil, BookOpen } from "lucide-react";
import { getAuthorAllBooks } from "@/server/actions/authors.actions";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

export default async function AuthorBooksPage() {
  const result = await getAuthorAllBooks();

  if (!result.success) {
    if (result.error === "Vui lòng đăng nhập") {
      redirect("/auth/login");
    }

    redirect("/author/register");
  }

  const books = result.data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Sách của tôi</h1>
        <Button href="/author/books/new" variant="primary">
          <Plus className="mr-1 h-4 w-4" /> Tạo sách mới
        </Button>
      </div>

      {books.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-gray-400">Bạn chưa có sách nào.</p>
          <Button href="/author/books/new" variant="secondary" className="mt-4">
            Tạo sách đầu tiên
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {books.map((book) => (
            <Card key={book.id} className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  {book.cover_image_url && (
                    <img
                      src={book.cover_image_url}
                      alt={book.title}
                      className="h-20 w-14 rounded object-cover"
                    />
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold text-white">{book.title}</h2>
                      {book.is_published ? (
                        <Badge variant="success">Đã xuất bản</Badge>
                      ) : (
                        <Badge variant="default">Nháp</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-gray-400">
                      {book._chapter_count} chương
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {new Date(book.created_at).toLocaleDateString("vi-VN")}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/author/books/${book.id}/chapters`}
                    className="flex items-center gap-1 rounded px-3 py-1.5 text-sm text-gray-300 hover:bg-gray-700 hover:text-white"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Quản lý chương
                  </Link>
                  <Link
                    href={`/author/books/${book.id}/edit`}
                    className="flex items-center gap-1 rounded px-3 py-1.5 text-sm text-gray-300 hover:bg-gray-700 hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Chỉnh sửa
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
