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

export async function getChapterReadingProgress(input: {
  bookId: string;
  chapterId: string;
}): Promise<ActionResult<{
  id: string;
  percent: number;
  last_read_at: string;
} | null>> {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { success: true, data: null };

    const supabase = await createSupabaseServer();
    const { data, error } = await supabase
      .from("reading_progress")
      .select("id, percent, last_read_at")
      .eq("user_id", userId)
      .eq("book_id", input.bookId)
      .eq("chapter_id", input.chapterId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return { success: true, data: null };

    return {
      success: true,
      data: {
        id: data.id,
        percent: Number(data.percent ?? 0),
        last_read_at: data.last_read_at,
      },
    };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function saveReadingProgress(
  input: {
    bookId: string;
    chapterId: string;
    percent: number;
  },
  options?: { skipRevalidate?: boolean },
): Promise<ActionResult<{ id: string }>> {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: "Vui lòng đăng nhập" };

    const safePercent = Math.max(0, Math.min(100, input.percent));
    const now = new Date().toISOString();
    const supabase = await createSupabaseServer();

    const { error: ensureRowError } = await supabase.from("reading_progress").upsert(
      {
        user_id: userId,
        book_id: input.bookId,
        chapter_id: input.chapterId,
        percent: safePercent,
        last_read_at: now,
        updated_at: now,
      },
      { onConflict: "user_id,book_id,chapter_id", ignoreDuplicates: true },
    );

    if (ensureRowError) {
      throw new Error(ensureRowError.message);
    }

    const { error: monotonicError } = await supabase
      .from("reading_progress")
      .update({ percent: safePercent, updated_at: now })
      .eq("user_id", userId)
      .eq("book_id", input.bookId)
      .eq("chapter_id", input.chapterId)
      .lt("percent", safePercent);

    if (monotonicError) {
      throw new Error(monotonicError.message);
    }

    const { data, error: touchError } = await supabase
      .from("reading_progress")
      .update({ last_read_at: now, updated_at: now })
      .eq("user_id", userId)
      .eq("book_id", input.bookId)
      .eq("chapter_id", input.chapterId)
      .select("id")
      .single();

    if (touchError || !data) {
      throw new Error(touchError?.message ?? "Không thể lưu tiến độ đọc");
    }

    if (!options?.skipRevalidate) {
      revalidatePath("/library");
      revalidatePath("/library/history");
    }

    return { success: true, data: { id: data.id } };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export type BookProgress = {
  chapterTitle: string;
  chapterSlug: string;
  percent: number;
  last_read_at: string;
};

export async function getBookReadingProgress(
  bookId: string,
): Promise<ActionResult<BookProgress | null>> {
  try {
    const supabase = await createSupabaseServer();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: true, data: null };
    }

    const { data, error } = await supabase
      .from("reading_progress")
      .select("percent, last_read_at, chapters(title, slug)")
      .eq("user_id", user.id)
      .eq("book_id", bookId)
      .order("last_read_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return { success: true, data: null };

    const chapters = data.chapters as unknown as { title: string; slug: string } | null;
    if (!chapters) return { success: true, data: null };

    return {
      success: true,
      data: {
        chapterTitle: chapters.title,
        chapterSlug: chapters.slug,
        percent: Number(data.percent ?? 0),
        last_read_at: data.last_read_at,
      },
    };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}
