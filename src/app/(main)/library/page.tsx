import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getUserPurchases } from "@/server/actions/purchases.actions";
import { getUserReadingProgress } from "@/server/actions/reading-progress.actions";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import type { UserPurchase, UserReadingProgress } from "@/types";
import { formatDate, formatPrice } from "@/lib/utils";

export default async function LibraryPage() {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const [purchasesResult, progressResult] = await Promise.all([
    getUserPurchases(),
    getUserReadingProgress(),
  ]);

  const purchases: UserPurchase[] = purchasesResult.success ? purchasesResult.data : [];
  const progresses: UserReadingProgress[] = progressResult.success ? progressResult.data : [];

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
            <Card className="p-4 text-gray-300">Bạn chưa mua nội dung nào.</Card>
          ) : (
            purchases.map((purchase) => {
              const bookTitle = purchase.books?.title ?? "Nội dung";

              return (
                <Card key={purchase.id} className="p-4 transition hover:border-violet-400/50">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-gray-100">{bookTitle}</p>
                      <p className="text-sm text-gray-400">Mua ngày {formatDate(purchase.created_at)}</p>
                    </div>
                    <Badge variant="published">{formatPrice(purchase.amount_cents)}</Badge>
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
            <Card className="p-4 text-gray-300">Chưa có dữ liệu tiến độ đọc.</Card>
          ) : (
            progresses.map((progress) => (
              <Card key={progress.id} className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-100">
                      {progress.books?.title ?? "Sách"}
                    </p>
                    <p className="text-sm text-gray-400">
                      {progress.chapters
                        ? `Chương: ${progress.chapters.title}`
                        : "Đang đọc toàn bộ sách"
                      } • {progress.percent.toFixed(0)}%
                    </p>
                  </div>
                  <div className="h-2 w-20 overflow-hidden rounded-full bg-gray-700">
                    <div className="h-full rounded-full bg-indigo-500" style={{ width: `${progress.percent}%` }} />
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
