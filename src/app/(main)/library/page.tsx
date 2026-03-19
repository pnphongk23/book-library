import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserPurchases } from "@/server/actions/purchases.actions";
import { getUserReadingProgress } from "@/server/actions/reading-progress.actions";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ProgressBar from "@/components/ui/ProgressBar";
import ProgressChip from "@/components/ui/ProgressChip";
import type { UserPurchase, UserReadingProgress } from "@/types";
import { formatDate, formatPrice } from "@/lib/utils";

export default async function LibraryPage() {
  const [purchasesResult, progressResult] = await Promise.all([
    getUserPurchases(),
    getUserReadingProgress(),
  ]);

  if (!purchasesResult.success || !progressResult.success) {
    redirect("/auth/login");
  }

  const purchases: UserPurchase[] = purchasesResult.data;
  const progresses: UserReadingProgress[] = progressResult.data;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Thư viện của tôi</h1>
        <Button href="/library/history" variant="ghost">Lịch sử đọc →</Button>
      </div>

      <section>
        <h2 className="mb-4 text-2xl font-semibold">Sách đã mua ({purchases.length})</h2>
        <div className="space-y-3">
          {purchases.length === 0 ? (
            <Card className="p-6 text-center">
              <p className="text-gray-300">Bạn chưa mua nội dung nào.</p>
              <Button href="/books" variant="secondary" className="mt-4">Khám phá sách</Button>
            </Card>
          ) : (
            purchases.map((purchase) => {
              const bookTitle = purchase.books?.title ?? "Nội dung";
              const bookSlug = purchase.books?.slug;

              return (
                <Card key={purchase.id} className="p-4 transition hover:border-violet-400/50">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-gray-100">{bookTitle}</p>
                      <p className="text-sm text-gray-400">Mua ngày {formatDate(purchase.created_at)}</p>
                      {bookSlug ? (
                        <Link href={`/books/${bookSlug}`} className="mt-2 inline-block text-sm text-cyan-300 hover:text-cyan-200">
                          Xem chi tiết
                        </Link>
                      ) : null}
                    </div>
                    <div className="text-right">
                      <Badge variant={purchase.status === "COMPLETED" ? "published" : "draft"}>{purchase.status}</Badge>
                      <p className="mt-2 text-sm text-amber-200">{formatPrice(purchase.amount_cents)}</p>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold">Tiến độ đọc gần đây ({progresses.length})</h2>
        <div className="space-y-3">
          {progresses.length === 0 ? (
            <Card className="p-6 text-center text-gray-300">Chưa có dữ liệu tiến độ đọc.</Card>
          ) : (
            progresses.map((progress) => {
              const bookSlug = progress.books?.slug;
              const chapterSlug = progress.chapters?.slug;
              const continueHref = bookSlug && chapterSlug ? `/read/${bookSlug}/${chapterSlug}` : null;

              return (
                <Card key={progress.id} className="p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-medium text-gray-100">{progress.books?.title ?? "Sách"}</p>
                      <p className="text-sm text-gray-400">
                        {progress.chapters ? `Chương: ${progress.chapters.title}` : "Đang đọc toàn bộ sách"}
                      </p>
                      {continueHref ? (
                        <Link href={continueHref} className="mt-1 inline-block text-sm text-cyan-300 hover:text-cyan-200">
                          Tiếp tục đọc
                        </Link>
                      ) : null}
                    </div>

                    <div className="w-full md:w-56">
                      <div className="mb-2 flex justify-end">
                        <ProgressChip percent={progress.percent} />
                      </div>
                      <ProgressBar percent={progress.percent} />
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
