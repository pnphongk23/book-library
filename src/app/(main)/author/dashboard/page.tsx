import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getAuthorDashboard } from "@/server/actions/authors.actions";
import Card from "@/components/ui/Card";
import StatsCard from "@/components/ui/StatsCard";
import Button from "@/components/ui/Button";
import { BookOpen, Star, Users, PenTool } from "lucide-react";
import type { ReviewItem } from "@/types";

export default async function AuthorDashboardPage() {
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const result = await getAuthorDashboard();

  if (!result.success) {
    return (
      <div className="space-y-6 text-center">
        <PenTool className="mx-auto h-16 w-16 text-gray-500" />
        <h1 className="text-2xl font-bold">Bạn chưa là tác giả</h1>
        <p className="text-gray-400">Đăng ký để bắt đầu chia sẻ tác phẩm.</p>
        <Button href="/author/register" variant="primary">Đăng ký làm tác giả</Button>
      </div>
    );
  }

  const stats = result.data;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Dashboard Tác giả</h1>
        <Button href="/author/my-books" variant="secondary">Quản lý sách</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          label="Tổng sách"
          value={stats.total_books}
          icon={BookOpen}
        />
        <StatsCard
          label="Đánh giá"
          value={stats.total_reviews}
          icon={Star}
        />
        <StatsCard
          label="Người theo dõi"
          value={stats.total_subscribers}
          icon={Users}
        />
        <StatsCard
          label="Điểm TB"
          value={stats.avg_rating ? stats.avg_rating.toFixed(1) : "—"}
          icon={Star}
        />
      </div>

      <Card className="p-6">
        <h2 className="mb-4 text-lg font-semibold">Đánh giá gần đây</h2>
        {stats.recent_reviews.length === 0 ? (
          <p className="text-gray-400">Chưa có đánh giá nào.</p>
        ) : (
          <ul className="space-y-3">
            {stats.recent_reviews.map((r: ReviewItem) => (
              <li key={r.id} className="border-b border-gray-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-amber-400">{"★".repeat(r.rating)}</span>
                  <span className="text-sm text-gray-500">
                    {new Date(r.created_at).toLocaleDateString("vi-VN")}
                  </span>
                </div>
                {r.title && <p className="mt-1 font-medium text-gray-200">{r.title}</p>}
                <p className="mt-1 text-sm text-gray-400">{r.content}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
