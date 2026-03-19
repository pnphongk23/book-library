"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServer } from "@/lib/supabase/server";
import type { ActionResult, UserReadingProgress } from "@/types";

async function getCurrentUserId() {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user?.id ?? null;
}

export async function getUserReadingProgress(): Promise<ActionResult<UserReadingProgress[]>> {
  try {
    const supabase = await createSupabaseServer();
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: "Vui lòng đăng nhập" };

    const { data, error } = await supabase
      .from("reading_progress")
      .select(
        `
        id, percent, last_read_at,
        books(id, title, slug, cover_image_url, author_profiles(pen_name)),
        chapters(title, slug)
      `,
      )
      .eq("user_id", userId)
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

export async function saveReadingProgress(input: {
  bookId: string;
  chapterId: string;
  percent: number;
}): Promise<ActionResult<{ id: string }>> {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: "Vui lòng đăng nhập" };

    const safePercent = Math.max(0, Math.min(100, input.percent));
    const supabase = await createSupabaseServer();

    const { data, error } = await supabase
      .from("reading_progress")
      .upsert(
        {
          user_id: userId,
          book_id: input.bookId,
          chapter_id: input.chapterId,
          percent: safePercent,
          last_read_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,book_id,chapter_id" },
      )
      .select("id")
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Không thể lưu tiến độ đọc");
    }

    revalidatePath("/library");
    revalidatePath("/library/history");

    return { success: true, data: { id: data.id } };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}
