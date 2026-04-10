import { notFound } from "next/navigation";
import { getBookById } from "@/server/actions/books.actions";
import { getAllCategories } from "@/server/actions/categories.actions";
import { createSupabaseServer } from "@/lib/supabase/server";
import BookForm from "@/components/admin/BookForm";
import PublishToggle from "@/components/author/PublishToggle";

type EditBookPageProps = {
  params: Promise<{ bookId: string }>;
};

export default async function EditBookPage({ params }: EditBookPageProps) {
  const { bookId } = await params;
  const result = await getBookById(bookId);

  if (!result.success || !result.data) notFound();

  const book = result.data;
  const catResult = await getAllCategories();
  const categories = catResult.success ? catResult.data : [];

  // Fetch current book's category IDs
  const supabase = await createSupabaseServer();
  const { data: bookCats } = await supabase
    .from("book_categories")
    .select("category_id")
    .eq("book_id", bookId);
  const categoryIds = (bookCats ?? []).map((bc: { category_id: string }) => bc.category_id);

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Chỉnh sửa sách</h1>
      <PublishToggle bookId={bookId} isPublished={book.is_published} />
      <BookForm
        initialValues={{
          id: book.id,
          title: book.title,
          description: book.description ?? "",
          formatType: book.format_type as "MARKDOWN" | "PDF" | "MIXED",
          premiumMode: book.premium_mode as "FREE" | "PREMIUM",
          bookPriceCents: book.book_price_cents ?? 0,
          coverImageUrl: book.cover_image_url ?? "",
          categoryIds,
        }}
        categories={categories}
      />
    </div>
  );
}
