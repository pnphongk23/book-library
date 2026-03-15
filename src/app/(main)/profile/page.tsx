import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getUserProfile } from "@/server/actions/users.actions";
import { getUserPurchases } from "@/server/actions/purchases.actions";
import { getUserReadingProgress } from "@/server/actions/reading-progress.actions";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { User, Book, Clock } from "lucide-react";
import type { UserPurchase, UserReadingProgress } from "@/types";

export default async function ProfilePage() {
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const [profileResult, purchasesResult, progressResult] = await Promise.all([
    getUserProfile(),
    getUserPurchases(),
    getUserReadingProgress(),
  ]);

  if (!profileResult.success) {
    return <div className="text-center text-red-400">Lỗi: {profileResult.error}</div>;
  }

  const profile = profileResult.data;
  const purchases = purchasesResult.success ? purchasesResult.data : [];
  const progress = progressResult.success ? progressResult.data : [];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Hồ sơ của tôi</h1>

      <Card className="p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-500/20">
            <User className="h-8 w-8 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-100">{profile.name}</h2>
            <p className="text-gray-400">{profile.email}</p>
            <p className="mt-1 text-sm text-gray-500">
              Vai trò: <span className="text-indigo-400">{profile.role}</span> · Tham gia:{" "}
              {new Date(profile.created_at).toLocaleDateString("vi-VN")}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <Book className="h-5 w-5 text-emerald-400" />
            <h3 className="text-lg font-semibold">Sách đã mua ({purchases.length})</h3>
          </div>
          {purchases.length === 0 ? (
            <p className="text-gray-400">Chưa mua sách nào.</p>
          ) : (
            <ul className="space-y-2">
              {purchases.slice(0, 5).map((p: UserPurchase) => (
                <li key={p.id} className="flex items-center justify-between text-sm">
                  <span className="text-gray-200">{p.books?.title ?? "Sách"}</span>
                  <span className="text-gray-500">{new Date(p.created_at).toLocaleDateString("vi-VN")}</span>
                </li>
              ))}
            </ul>
          )}
          {purchases.length > 5 && (
            <Button href="/library" variant="ghost" className="mt-3 text-sm">
              Xem tất cả →
            </Button>
          )}
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5 text-amber-400" />
            <h3 className="text-lg font-semibold">Đang đọc ({progress.length})</h3>
          </div>
          {progress.length === 0 ? (
            <p className="text-gray-400">Chưa có lịch sử đọc.</p>
          ) : (
            <ul className="space-y-2">
              {progress.slice(0, 5).map((p: UserReadingProgress) => (
                <li key={p.id} className="flex items-center justify-between text-sm">
                  <span className="text-gray-200">{p.books?.title ?? "Sách"}</span>
                  <span className="text-gray-500">{p.percent}%</span>
                </li>
              ))}
            </ul>
          )}
          {progress.length > 5 && (
            <Button href="/library" variant="ghost" className="mt-3 text-sm">
              Xem tất cả →
            </Button>
          )}
        </Card>
      </div>
    </div>
  );
}
