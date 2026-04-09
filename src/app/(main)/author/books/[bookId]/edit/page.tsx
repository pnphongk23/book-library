import { redirect } from "next/navigation";
import { getBookById } from "@/server/actions/books.actions";
import { getAllCategories } from "@/server/actions/categories.actions";
import { createSupabaseServer } from "@/lib/supabase/server";
import AuthorBookForm from "@/components/author/AuthorBookForm";
import PublishToggle from "@/components/author/PublishToggle";
import Card from "@/components/ui/Card";

type Props = { params: Promise<{ bookId: string }> };

export default async function AuthorBookEditPage({ params }: Props) {
  const { bookId } = await params;
  const bookResult = await getBookById(bookId);

  if (!bookResult.success) {
    redirect("/author/books");
  }

  const book = bookResult.data;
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
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Chỉnh sửa sách</h1>
      <PublishToggle bookId={bookId} isPublished={book.is_published} />
      <AuthorBookForm
        initialValues={{
          id: book.id,
          title: book.title,
          description: book.description ?? undefined,
          coverImageUrl: book.cover_image_url ?? undefined,
          formatType: book.format_type as "PDF" | "MARKDOWN" | "MIXED",
          premiumMode: book.premium_mode as "FREE" | "PREMIUM",
          bookPriceCents: book.book_price_cents ?? 0,
          categoryIds,
        }}
        categories={categories}
      />
    </div>
  );
}
