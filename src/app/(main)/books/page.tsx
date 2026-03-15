import { getBooks } from "@/server/actions/books.actions";
import { getAllCategories } from "@/server/actions/categories.actions";
import SearchBar from "@/components/ui/SearchBar";
import BookGrid from "@/components/books/BookGrid";
import BookFilter from "@/components/books/BookFilter";
import Pagination from "@/components/ui/Pagination";

type BooksPageProps = {
  searchParams: Promise<{
    q?: string;
    category?: string;
    format?: string;
    premium?: string;
    page?: string;
  }>;
};

const PAGE_SIZE = 12;

export default async function BooksPage({ searchParams }: BooksPageProps) {
  const { q, category, format, premium, page } = await searchParams;
  const currentPage = Math.max(Number(page || 1), 1);

  const [booksResult, categoriesResult] = await Promise.all([
    getBooks({
      q,
      category,
      format: format as "PDF" | "MARKDOWN" | "MIXED" | undefined,
      premium: premium as "true" | "false" | undefined,
      page: currentPage,
      limit: PAGE_SIZE,
      isPublished: true,
    }),
    getAllCategories(),
  ]);

  const books = booksResult.success ? booksResult.data.data : [];
  const total = booksResult.success ? booksResult.data.total : 0;
  const categories = categoriesResult.success ? categoriesResult.data : [];
  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  return (
    <div className="space-y-6">
      <SearchBar placeholder="Tìm theo tên sách hoặc mô tả..." />

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <BookFilter categories={categories} />
        <BookGrid books={books} />
      </div>

      <Pagination currentPage={currentPage} totalPages={totalPages} />
    </div>
  );
}
