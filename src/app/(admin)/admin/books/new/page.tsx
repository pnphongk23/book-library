import { getAllCategories } from "@/server/actions/categories.actions";
import BookForm from "@/components/admin/BookForm";

export default async function NewBookPage() {
  const catResult = await getAllCategories();
  const categories = catResult.success ? catResult.data : [];

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Thêm sách mới</h1>
      <BookForm categories={categories} />
    </div>
  );
}
