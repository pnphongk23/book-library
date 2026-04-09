import { getAllCategories } from "@/server/actions/categories.actions";
import AuthorBookForm from "@/components/author/AuthorBookForm";

export default async function AuthorBookNewPage() {
  const catResult = await getAllCategories();
  const categories = catResult.success ? catResult.data : [];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Tạo sách mới</h1>
      <p className="text-gray-400">Điền thông tin sách bên dưới. Sách sẽ được tạo ở trạng thái nháp.</p>
      <AuthorBookForm categories={categories} />
    </div>
  );
}
