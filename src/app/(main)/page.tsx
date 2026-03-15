import Link from "next/link";
import { getFeaturedBooks } from "@/server/actions/books.actions";
import { getAllCategories } from "@/server/actions/categories.actions";
import BookGrid from "@/components/books/BookGrid";
import Button from "@/components/ui/Button";

export default async function HomePage() {
  const [booksResult, categoriesResult] = await Promise.all([
    getFeaturedBooks(8),
    getAllCategories(),
  ]);

  const featuredBooks = booksResult.success ? booksResult.data : [];
  const categories = categoriesResult.success ? categoriesResult.data.slice(0, 8) : [];

  return (
    <div className="space-y-16">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-fuchsia-600/20 via-violet-600/20 to-cyan-500/20 p-8 sm:p-12">
        <h1 className="max-w-3xl text-3xl font-bold leading-tight text-gray-100 sm:text-5xl">
          Khám phá thế giới sách điện tử
        </h1>
        <p className="mt-4 max-w-2xl text-gray-300">
          Đọc sách mọi lúc mọi nơi với thư viện phong phú, nội dung chất lượng và trải nghiệm đọc hiện đại.
        </p>
        <div className="mt-8">
          <Button href="/books" size="lg">Khám phá ngay</Button>
        </div>
      </section>

      <section>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Sách nổi bật</h2>
          <Link href="/books" className="text-sm text-violet-300 hover:text-violet-200">Xem tất cả</Link>
        </div>
        <BookGrid books={featuredBooks} />
      </section>

      <section>
        <h2 className="mb-6 text-2xl font-semibold">Danh mục phổ biến</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/books?category=${category.slug}`}
              className="rounded-2xl border border-white/10 bg-gray-900/50 p-5 backdrop-blur-xl transition hover:border-violet-400/50 hover:shadow-[0_0_30px_rgba(139,92,246,0.25)]"
            >
              <h3 className="font-semibold text-gray-100">{category.name}</h3>
              <p className="mt-1 text-sm text-gray-400 line-clamp-2">{category.description || "Khám phá bộ sưu tập sách hấp dẫn."}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-white/10 bg-gray-900/50 p-8 text-center backdrop-blur-xl">
        <h2 className="text-2xl font-semibold">Sẵn sàng bắt đầu hành trình đọc?</h2>
        <p className="mt-2 text-gray-300">Tham gia BookLibrary để lưu thư viện cá nhân và mở khóa nội dung premium.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button href="/auth/register">Tạo tài khoản</Button>
          <Button href="/books" variant="secondary">Duyệt sách</Button>
        </div>
      </section>
    </div>
  );
}
