import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import Card from "@/components/ui/Card";
import AuthorRegisterForm from "@/components/author/AuthorRegisterForm";

export default async function AuthorRegisterPage() {
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  // Check if already an author
  const { data: existing } = await supabase
    .from("author_profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) redirect("/author/dashboard");

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-3xl font-bold">Đăng ký Tác giả</h1>
      <p className="text-gray-400">
        Trở thành tác giả để chia sẻ tác phẩm của bạn với cộng đồng độc giả.
      </p>
      <Card className="p-6">
        <AuthorRegisterForm />
      </Card>
    </div>
  );
}
