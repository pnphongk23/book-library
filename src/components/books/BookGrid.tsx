import BookCard from "@/components/books/BookCard";

type BookGridItem = {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  cover_image_url?: string | null;
  is_premium?: boolean;
  book_price_cents?: number | null;
  reviews?: Array<{ rating: number }>;
  author_profiles?:
    | { pen_name: string; profiles?: { name: string } | null }
    | Array<{ pen_name: string; profiles?: { name: string } | null }>
    | null;
};

type BookGridProps = {
  books: BookGridItem[];
};

export function BookGrid({ books }: BookGridProps) {
  if (!books.length) {
    return (
      <div className="rounded-2xl border border-white/10 bg-gray-900/40 p-8 text-center text-gray-300">
        Không tìm thấy sách phù hợp.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
      {books.map((book) => (
        <BookCard key={book.id} book={book} />
      ))}
    </div>
  );
}

export default BookGrid;
