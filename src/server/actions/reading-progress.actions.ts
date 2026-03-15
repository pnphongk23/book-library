"use server";

import { createSupabaseServer } from "@/lib/supabase/server";
import type { ActionResult, UserReadingProgress } from "@/types";

export async function getUserReadingProgress(): Promise<ActionResult<UserReadingProgress[]>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    const { data, error } = await supabase
      .from("reading_progress")
      .select(`
        id, percent, last_read_at,
        books(id, title, slug, cover_image_url, author_profiles(pen_name)),
        chapters(title, slug)
      `)
      .eq("user_id", user.id)
      .order("last_read_at", { ascending: false });

    if (error) throw new Error(error.message);

    return { success: true, data: (data ?? []) as unknown as UserReadingProgress[] };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function getReadingHistory(): Promise<ActionResult<UserReadingProgress[]>> {
  return getUserReadingProgress();
}
