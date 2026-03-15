import { Trash2 } from "lucide-react";
import { getAllCategories, deleteCategory } from "@/server/actions/categories.actions";
import CategoryForm from "@/components/admin/CategoryForm";
import Card from "@/components/ui/Card";

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
};

export default async function AdminCategoriesPage() {
  const result = await getAllCategories();

  if (!result.success) {
    return <Card className="p-4 text-red-300">{result.error}</Card>;
  }

  const categories = result.data as CategoryRow[];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Quản lý danh mục</h1>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Tạo danh mục mới</h2>
        <CategoryForm />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Chỉnh sửa / Xóa danh mục</h2>
        <div className="space-y-4">
          {categories.map((category: CategoryRow) => (
            <Card key={category.id} className="p-4">
              <div className="mb-3 flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-gray-100">{category.name}</p>
                  <p className="text-sm text-gray-400">/{category.slug}</p>
                </div>
                <form
                  action={async () => {
                    "use server";
                    await deleteCategory(category.id);
                  }}
                >
                  <button className="rounded-lg border border-red-500/40 p-2 text-red-300 hover:bg-red-500/10" title="Xóa">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </form>
              </div>
              <CategoryForm
                initialValues={{
                  id: category.id,
                  name: category.name,
                  description: category.description ?? "",
                }}
              />
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
