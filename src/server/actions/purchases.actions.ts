"use server";

import { createSupabaseServer } from "@/lib/supabase/server";
import type { ActionResult, UserPurchase } from "@/types";

export async function getUserPurchases(): Promise<ActionResult<UserPurchase[]>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    const { data, error } = await supabase
      .from("purchases")
      .select(`
        id, amount_cents, status, created_at,
        books(id, title, slug, cover_image_url, author_profiles(pen_name))
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    return { success: true, data: (data ?? []) as unknown as UserPurchase[] };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}
