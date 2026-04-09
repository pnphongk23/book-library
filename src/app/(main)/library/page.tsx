import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserPurchases } from "@/server/actions/purchases.actions";
import { getUserReadingProgress } from "@/server/actions/reading-progress.actions";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import ProgressBar from "@/components/ui/ProgressBar";
import ProgressChip from "@/components/ui/ProgressChip";
import Pagination from "@/components/ui/Pagination";
import type { UserPurchase, UserReadingProgress } from "@/types";
import { formatDate, formatPrice } from "@/lib/utils";

const ITEMS_PER_PAGE = 12;

type LibraryPageProps = {
  searchParams: Promise<{ page?: string }>;
};

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const params = await searchParams;
  const currentPage = Math.max(1, parseInt(params.page ?? "1", 10) || 1);

  const [purchasesResult, progressResult] = await Promise.all([
    getUserPurchases(),
    getUserReadingProgress(),
  ]);

  if (!purchasesResult.success || !progressResult.success) {
    redirect("/auth/login");
  }

  const allPurchases: UserPurchase[] = purchasesResult.data;
  const progresses: UserReadingProgress[] = progressResult.data;

  // Pagination
  const totalPages = Math.max(1, Math.ceil(allPurchases.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
  const purchases = allPurchases.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  // Build progress lookup by book slug
  const progressByBookSlug = new Map<string, UserReadingProgress>();
  for (const p of progresses) {
    if (p.books?.slug) {
      progressByBookSlug.set(p.books.slug, p);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Thư viện của tôi</h1>
        <Button href="/library/history" variant="ghost">Lịch sử đọc →</Button>
      </div>

      <section>
        <h2 className="mb-4 text-2xl font-semibold">Sách đã mua ({allPurchases.length})</h2>

        {allPurchases.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-gray-300">Bạn chưa mua sách nào.</p>
            <Button href="/books" variant="secondary" className="mt-4">Khám phá sách</Button>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {purchases.map((purchase) => {
                const book = purchase.books;
                const bookSlug = book?.slug;
                const progress = bookSlug ? progressByBookSlug.get(bookSlug) : null;
                const continueHref = progress?.chapters?.slug && bookSlug
                  ? `/read/${bookSlug}/${progress.chapters.slug}`
                  : bookSlug
                    ? `/books/${bookSlug}`
                    : null;

                return (
                  <Card key={purchase.id} className="overflow-hidden transition hover:border-violet-400/50">
                    {/* Cover image */}
                    <div className="relative aspect-[3/4] w-full bg-gray-800/60">
                      {book?.cover_image_url ? (
                        <Image
                          src={book.cover_image_url}
                          alt={book?.title ?? "Sách"}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-gray-500">
                          Không có ảnh bìa
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-4">
                      <p className="font-medium text-gray-100 line-clamp-2">{book?.title ?? "Nội dung"}</p>
                      <p className="mt-1 text-sm text-gray-400">
                        {(Array.isArray(book?.author_profiles)
                          ? book?.author_profiles[0]?.pen_name
                          : book?.author_profiles?.pen_name) ?? "Tác giả"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Mua ngày {formatDate(purchase.created_at)} · {formatPrice(purchase.amount_cents)}
                      </p>

                      {/* Reading progress */}
                      {progress ? (
                        <div className="mt-3">
                          <div className="mb-1 flex items-center justify-between">
                            <span className="text-xs text-gray-400">
                              Đang đọc: {progress.chapters?.title ?? ""}
                            </span>
                            <ProgressChip percent={progress.percent} />
                          </div>
                          <ProgressBar percent={progress.percent} />
                        </div>
                      ) : null}

                      {/* CTA */}
                      <div className="mt-3">
                        {continueHref ? (
                          <Link
                            href={continueHref}
                            className="inline-block rounded-lg bg-violet-500/20 px-3 py-1.5 text-sm font-medium text-violet-300 transition hover:bg-violet-500/30"
                          >
                            {progress ? "Tiếp tục đọc" : "Bắt đầu đọc"}
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 ? (
              <div className="mt-6">
                <Pagination
                  currentPage={safePage}
                  totalPages={totalPages}
                />
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
