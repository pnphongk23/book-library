import Link from "next/link";
import { Eye, Edit, Trash2, Plus } from "lucide-react";
import { getBooks, deleteBook } from "@/server/actions/books.actions";
import DataTable from "@/components/admin/DataTable";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";
import Card from "@/components/ui/Card";

type BookRow = {
  id: string;
  slug: string;
  title: string;
  is_published: boolean;
  is_premium: boolean;
  created_at: string;
};

export default async function AdminBooksPage() {
  const result = await getBooks({ page: 1, limit: 50 });

  if (!result.success) {
    return <Card className="p-4 text-red-300">{result.error}</Card>;
  }

  const books = result.data.data as BookRow[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Quản lý sách</h1>
        <Button href="/admin/books/new" icon={<Plus className="h-4 w-4" />}>
          Thêm sách mới
        </Button>
      </div>

      <DataTable<BookRow>
        data={books}
        columns={[
          { key: "title", header: "Tiêu đề" },
          {
            key: "is_published",
            header: "Trạng thái",
            render: (book) => (book.is_published ? <Badge variant="published">Đã xuất bản</Badge> : <Badge variant="draft">Bản nháp</Badge>),
          },
          {
            key: "is_premium",
            header: "Premium",
            render: (book) => (book.is_premium ? <Badge variant="premium">Premium</Badge> : <Badge variant="free">Miễn phí</Badge>),
          },
          {
            key: "created_at",
            header: "Ngày tạo",
            render: (book) => formatDate(book.created_at),
          },
          {
            key: "actions",
            header: "Thao tác",
            render: (book) => (
              <div className="flex items-center gap-2">
                <Link href={`/books/${book.slug}`} className="rounded-lg border border-white/10 p-2 text-gray-300 hover:border-violet-400/50"><Eye className="h-4 w-4" /></Link>
                <Link href={`/admin/books/${book.id}/edit`} className="rounded-lg border border-white/10 p-2 text-gray-300 hover:border-violet-400/50"><Edit className="h-4 w-4" /></Link>
                <form
                  action={async () => {
                    "use server";
                    await deleteBook(book.id);
                  }}
                >
                  <button className="rounded-lg border border-red-500/40 p-2 text-red-300 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
                </form>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
