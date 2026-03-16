import { redirect } from "next/navigation";
import { getReadingHistory } from "@/server/actions/reading-progress.actions";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { Clock } from "lucide-react";
import type { UserReadingProgress } from "@/types";

export default async function ReadingHistoryPage() {
  const result = await getReadingHistory();
  if (!result.success) {
    redirect("/auth/login");
  }

  const progress: UserReadingProgress[] = result.data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Lịch sử đọc</h1>
        <Button href="/library" variant="ghost">← Thư viện</Button>
      </div>

      {progress.length === 0 ? (
        <Card className="p-8 text-center">
          <Clock className="mx-auto mb-3 h-12 w-12 text-gray-500" />
          <p className="text-gray-400">Bạn chưa đọc sách nào.</p>
          <Button href="/books" variant="secondary" className="mt-4">
            Khám phá sách
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {progress.map((item) => (
            <Card key={item.id} className="flex items-center gap-4 p-4">
              <div className="flex-1">
                <h3 className="font-semibold text-gray-100">{item.books?.title ?? "Sách"}</h3>
                <p className="text-sm text-gray-400">
                  Chương: {item.chapters?.title ?? "—"} · Tiến độ: {item.percent}%
                </p>
              </div>
              <div className="text-right text-sm text-gray-500">
                {new Date(item.last_read_at).toLocaleDateString("vi-VN")}
              </div>
              <div className="h-2 w-24 overflow-hidden rounded-full bg-gray-700">
                <div
                  className="h-full rounded-full bg-indigo-500"
                  style={{ width: `${item.percent}%` }}
                />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
