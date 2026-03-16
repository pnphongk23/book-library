import { notFound } from "next/navigation";
import { getBookById } from "@/server/actions/books.actions";
import BookForm from "@/components/admin/BookForm";

type EditBookPageProps = {
  params: Promise<{ bookId: string }>;
};

export default async function EditBookPage({ params }: EditBookPageProps) {
  const { bookId } = await params;
  const result = await getBookById(bookId);

  if (!result.success || !result.data) notFound();

  const book = result.data;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Chỉnh sửa sách</h1>
      <BookForm
        initialValues={{
          id: book.id,
          title: book.title,
          slug: book.slug,
          description: book.description ?? "",
          formatType: book.format_type,
          premiumMode: book.premium_mode,
          bookPriceCents: book.book_price_cents ?? 0,
          coverImageUrl: book.cover_image_url ?? "",
          isPublished: book.is_published,
        }}
      />
    </div>
  );
}
