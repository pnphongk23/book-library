import { redirect } from "next/navigation";
import { getAuthorOwnBooks } from "@/server/actions/authors.actions";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import BookGrid from "@/components/books/BookGrid";
import { Plus } from "lucide-react";

export default async function AuthorBooksPage() {
  const result = await getAuthorOwnBooks();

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
        <Button href="/admin/books/new" variant="primary">
          <Plus className="mr-1 h-4 w-4" /> Tạo sách mới
        </Button>
      </div>

      {books.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-gray-400">Bạn chưa có sách nào.</p>
          <Button href="/admin/books/new" variant="secondary" className="mt-4">
            Tạo sách đầu tiên
          </Button>
        </Card>
      ) : (
        <BookGrid books={books} />
      )}
    </div>
  );
}
