import { redirect } from "next/navigation";
import { getReadingHistory } from "@/server/actions/reading-progress.actions";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { Clock } from "lucide-react";
import type { UserReadingProgress } from "@/types";
import HistoryListItem from "@/components/library/HistoryListItem";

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
            <HistoryListItem key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
