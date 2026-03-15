import { BookOpen, Users, BarChart3, Crown } from "lucide-react";
import { getDashboardStats } from "@/server/actions/admin.actions";
import StatsCard from "@/components/ui/StatsCard";
import Card from "@/components/ui/Card";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

export default async function AdminDashboardPage() {
  const result = await getDashboardStats();

  if (!result.success) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-center">
        <p className="text-red-300">{result.error}</p>
      </div>
    );
  }

  const stats = result.data;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Tổng quan hệ thống</h1>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard icon={BookOpen} label="Tổng số sách" value={stats.total_books} />
        <StatsCard icon={Users} label="Tổng người dùng" value={stats.total_users} />
        <StatsCard icon={BarChart3} label="Tổng danh mục" value={stats.total_categories} />
        <StatsCard icon={Crown} label="Tổng giao dịch" value={stats.total_purchases} />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-xl font-semibold">Sách mới nhất</h2>
          <div className="space-y-3">
            {stats.latest_books.map((book) => (
              <Link
                key={book.id}
                href={`/admin/books/${book.id}/edit`}
                className="flex items-center justify-between rounded-xl border border-white/10 px-3 py-2 text-sm text-gray-300 transition hover:border-violet-400/50"
              >
                <span>{book.title}</span>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 text-xl font-semibold">Người dùng mới</h2>
          <div className="space-y-3">
            {stats.latest_users.map((user) => (
              <div key={user.id} className="flex items-center justify-between rounded-xl border border-white/10 px-3 py-2 text-sm text-gray-300">
                <span>{user.name || user.email}</span>
                <span className="text-gray-500">{formatDate(user.created_at)}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </div>
  );
}
