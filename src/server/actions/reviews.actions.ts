"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createSupabaseServer } from "@/lib/supabase/server";
import type { ActionResult, ReviewItem } from "@/types";

const createReviewSchema = z.object({
  bookId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(200).optional(),
  content: z.string().min(10, "Nội dung phải có ít nhất 10 ký tự"),
});

export async function getBookReviews(
  bookId: string,
): Promise<ActionResult<ReviewItem[]>> {
  try {
    const supabase = await createSupabaseServer();

    const { data, error } = await supabase
      .from("reviews")
      .select("id, rating, title, content, created_at, profiles(name, avatar_url)")
      .eq("book_id", bookId)
      .eq("is_visible", true)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    return { success: true, data: (data ?? []) as unknown as ReviewItem[] };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function createReview(
  input: z.infer<typeof createReviewSchema>,
): Promise<ActionResult<{ id: string }>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    const parsed = createReviewSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
    }

    // Check existing review
    const { data: existing } = await supabase
      .from("reviews")
      .select("id")
      .eq("user_id", user.id)
      .eq("book_id", parsed.data.bookId)
      .maybeSingle();

    if (existing) {
      return { success: false, error: "Bạn đã đánh giá sách này" };
    }

    const { data: review, error } = await supabase
      .from("reviews")
      .insert({
        user_id: user.id,
        book_id: parsed.data.bookId,
        rating: parsed.data.rating,
        title: parsed.data.title ?? null,
        content: parsed.data.content,
      })
      .select("id")
      .single();

    if (error) throw new Error(error.message);

    revalidatePath(`/books/${parsed.data.bookId}`);

    return { success: true, data: { id: review.id }, message: "Đánh giá thành công" };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function deleteReview(
  reviewId: string,
): Promise<ActionResult<{ id: string }>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    // Owner or admin check
    const { data: review } = await supabase
      .from("reviews")
      .select("id, user_id, book_id")
      .eq("id", reviewId)
      .single();

    if (!review) return { success: false, error: "Không tìm thấy đánh giá" };

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (review.user_id !== user.id && profile?.role !== "ADMIN") {
      return { success: false, error: "Bạn không có quyền xóa đánh giá này" };
    }

    const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
    if (error) throw new Error(error.message);

    revalidatePath(`/books/${review.book_id}`);

    return { success: true, data: { id: reviewId }, message: "Xóa đánh giá thành công" };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}
