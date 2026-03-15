"use server";

import { createSupabaseServer } from "@/lib/supabase/server";
import type { ActionResult, AdminDashboardStats, FeaturedBook } from "@/types";

export async function getDashboardStats(): Promise<ActionResult<AdminDashboardStats>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "ADMIN") {
      return { success: false, error: "Bạn không có quyền truy cập" };
    }

    const [booksRes, usersRes, categoriesRes, purchasesRes, latestBooksRes, latestUsersRes] =
      await Promise.all([
        supabase.from("books").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("categories").select("id", { count: "exact", head: true }),
        supabase.from("purchases").select("id", { count: "exact", head: true }),
        supabase
          .from("books")
          .select("id, title, slug, cover_image_url, author_profiles(pen_name)")
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("profiles")
          .select("id, name, email, created_at")
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

    return {
      success: true,
      data: {
        total_books: booksRes.count ?? 0,
        total_users: usersRes.count ?? 0,
        total_categories: categoriesRes.count ?? 0,
        total_purchases: purchasesRes.count ?? 0,
        latest_books: (latestBooksRes.data ?? []) as unknown as FeaturedBook[],
        latest_users: (latestUsersRes.data ?? []) as AdminDashboardStats["latest_users"],
      },
    };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}
