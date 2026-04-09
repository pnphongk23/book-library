"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServer } from "@/lib/supabase/server";
import { ensureAuthenticated } from "@/lib/auth-helpers";
import { validatePurchaseRequest, buildPurchasePayload } from "@/lib/purchase-logic";
import type { ActionResult, UserPurchase } from "@/types";

/**
 * 1-click book purchase. Creates a COMPLETED purchase immediately.
 * Validates: auth, book is premium + published, not already purchased.
 */
export async function purchaseBook(
  bookId: string,
): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    const authResult = await ensureAuthenticated();
    if (!authResult.success) return authResult;

    const { data: { user, supabase } } = authResult;

    // Fetch book info
    const { data: book, error: bookError } = await supabase
      .from("books")
      .select("id, slug, is_premium, is_published, book_price_cents")
      .eq("id", bookId)
      .single();

    if (bookError || !book) {
      return { success: false, error: "Không tìm thấy sách" };
    }

    // Check existing purchase
    const { data: existing } = await supabase
      .from("purchases")
      .select("id")
      .eq("user_id", user.id)
      .eq("book_id", bookId)
      .limit(1)
      .maybeSingle();

    // Validate using pure business logic
    const validation = validatePurchaseRequest({
      userId: user.id,
      book: {
        id: book.id,
        slug: book.slug,
        is_premium: book.is_premium,
        is_published: book.is_published,
        book_price_cents: book.book_price_cents,
      },
      existingPurchase: existing ? { id: existing.id } : null,
    });

    if (!validation.success) return validation;

    // Already owned — return success with redirect
    if (validation.data.alreadyOwned) {
      return {
        success: true,
        data: { redirectTo: validation.data.redirectTo },
        message: "Bạn đã mua sách này rồi",
      };
    }

    // Build and insert purchase
    const payload = buildPurchasePayload(user.id, bookId, book.book_price_cents!);
    const { error: insertError } = await supabase.from("purchases").insert(payload);

    if (insertError) {
      // UNIQUE constraint violation = concurrent duplicate
      if (insertError.code === "23505") {
        return {
          success: true,
          data: { redirectTo: `/books/${book.slug}` },
          message: "Bạn đã mua sách này rồi",
        };
      }
      throw new Error(insertError.message);
    }

    // Revalidate pages
    revalidatePath("/library");
    revalidatePath(`/books/${book.slug}`);

    return {
      success: true,
      data: { redirectTo: `/books/${book.slug}` },
      message: "Mua thành công! Bạn đã mở khóa toàn bộ nội dung sách.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Có lỗi xảy ra. Vui lòng thử lại.",
    };
  }
}

/**
 * Check if current user has purchased a specific book.
 * Returns false for unauthenticated users.
 */
export async function hasUserPurchasedBook(bookId: string): Promise<boolean> {
  try {
    const supabase = await createSupabaseServer();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { data } = await supabase
      .from("purchases")
      .select("id")
      .eq("user_id", user.id)
      .eq("book_id", bookId)
      .eq("status", "COMPLETED")
      .limit(1)
      .maybeSingle();

    return Boolean(data);
  } catch {
    return false;
  }
}

/**
 * Get all purchases for the current user, with book details.
 */
export async function getUserPurchases(): Promise<ActionResult<UserPurchase[]>> {
  try {
    const supabase = await createSupabaseServer();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    const { data, error } = await supabase
      .from("purchases")
      .select(
        `
        id, book_id, amount_cents, status, currency, created_at,
        books(id, title, slug, cover_image_url, author_profiles(pen_name))
      `,
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    return { success: true, data: (data ?? []) as unknown as UserPurchase[] };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Lỗi không xác định",
    };
  }
}
