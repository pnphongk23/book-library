"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServer } from "@/lib/supabase/server";
import type { ActionResult, UserPurchase } from "@/types";

type CheckoutTargetType = "BOOK" | "CHAPTER";

export type CheckoutSummary = {
  targetType: CheckoutTargetType;
  targetId: string;
  title: string;
  subtitle: string;
  bookSlug: string;
  chapterSlug?: string;
  priceCents: number;
  currency: string;
  requiresPurchase: boolean;
  isAlreadyOwned: boolean;
};

async function getCurrentUserId() {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user?.id ?? null;
}

export async function getUserPurchases(): Promise<ActionResult<UserPurchase[]>> {
  try {
    const supabase = await createSupabaseServer();
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: "Vui lòng đăng nhập" };

    const { data, error } = await supabase
      .from("purchases")
      .select(
        `
        id, target_type, book_id, chapter_id, amount_cents, status, currency, created_at,
        books(id, title, slug, cover_image_url, author_profiles(pen_name))
      `,
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    return { success: true, data: (data ?? []) as unknown as UserPurchase[] };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function getCheckoutSummary(
  targetType: CheckoutTargetType,
  targetId: string,
): Promise<ActionResult<CheckoutSummary>> {
  try {
    const supabase = await createSupabaseServer();
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: "Vui lòng đăng nhập" };

    if (targetType === "BOOK") {
      const { data: book, error: bookError } = await supabase
        .from("books")
        .select("id, title, slug, is_premium, book_price_cents, author_profiles(pen_name)")
        .eq("id", targetId)
        .eq("is_published", true)
        .maybeSingle();

      if (bookError || !book) {
        return { success: false, error: "Không tìm thấy sách để thanh toán" };
      }

      const { data: chapterIds } = await supabase
        .from("chapters")
        .select("id")
        .eq("book_id", book.id);

      const chapterIdList = (chapterIds ?? []).map((c) => c.id).filter(Boolean);
      let purchaseQuery = supabase
        .from("purchases")
        .select("id")
        .eq("user_id", userId)
        .eq("status", "COMPLETED");

      if (chapterIdList.length > 0) {
        purchaseQuery = purchaseQuery.or(
          `book_id.eq.${book.id},chapter_id.in.(${chapterIdList.join(",")})`,
        );
      } else {
        purchaseQuery = purchaseQuery.eq("book_id", book.id);
      }

      const { data: existing } = await purchaseQuery.limit(1).maybeSingle();
      const isAlreadyOwned = Boolean(existing);
      const requiresPurchase = Boolean(book.is_premium) && !isAlreadyOwned;
      const authorRaw = book as unknown as {
        author_profiles?: { pen_name?: string } | Array<{ pen_name?: string }> | null;
      };
      const authorProfiles = authorRaw.author_profiles;
      const authorName = Array.isArray(authorProfiles)
        ? (authorProfiles[0]?.pen_name ?? "Tác giả")
        : (authorProfiles?.pen_name ?? "Tác giả");

      return {
        success: true,
        data: {
          targetType,
          targetId: book.id,
          title: book.title,
          subtitle: `Mua quyền truy cập sách của ${authorName}`,
          bookSlug: book.slug,
          priceCents: book.is_premium ? (book.book_price_cents ?? 0) : 0,
          currency: "VND",
          requiresPurchase,
          isAlreadyOwned,
        },
      };
    }

    const { data: chapter, error: chapterError } = await supabase
      .from("chapters")
      .select(
        `
        id, title, slug, is_premium, is_free_preview, chapter_price_cents,
        books!inner(id, title, slug, is_premium, book_price_cents)
      `,
      )
      .eq("id", targetId)
      .eq("is_published", true)
      .maybeSingle();

    if (chapterError || !chapter) {
      return { success: false, error: "Không tìm thấy chương để thanh toán" };
    }

    const chapterRaw = chapter as unknown as {
      id: string;
      title: string;
      slug: string;
      is_premium: boolean;
      is_free_preview: boolean;
      chapter_price_cents: number | null;
      books:
        | { id: string; title: string; slug: string; is_premium: boolean; book_price_cents: number | null }
        | Array<{ id: string; title: string; slug: string; is_premium: boolean; book_price_cents: number | null }>;
    };

    const chapterBook = Array.isArray(chapterRaw.books)
      ? chapterRaw.books[0]
      : chapterRaw.books;

    if (!chapterBook) {
      return { success: false, error: "Không tìm thấy sách của chương" };
    }

    const { data: existing } = await supabase
      .from("purchases")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "COMPLETED")
      .or(`chapter_id.eq.${chapterRaw.id},book_id.eq.${chapterBook.id}`)
      .limit(1)
      .maybeSingle();

    const isAlreadyOwned = Boolean(existing);
    const isPremiumTarget = Boolean(chapterRaw.is_premium || chapterBook.is_premium);
    const requiresPurchase = isPremiumTarget && !chapterRaw.is_free_preview && !isAlreadyOwned;

    return {
      success: true,
      data: {
        targetType,
        targetId: chapterRaw.id,
        title: `${chapterBook.title} · ${chapterRaw.title}`,
        subtitle: "Mua quyền truy cập theo chương",
        bookSlug: chapterBook.slug,
        chapterSlug: chapterRaw.slug,
        priceCents: chapterRaw.chapter_price_cents ?? chapterBook.book_price_cents ?? 0,
        currency: "VND",
        requiresPurchase,
        isAlreadyOwned,
      },
    };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function completeCheckout(
  targetType: CheckoutTargetType,
  targetId: string,
): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: "Vui lòng đăng nhập" };

    const summaryResult = await getCheckoutSummary(targetType, targetId);
    if (!summaryResult.success) return summaryResult;

    const summary = summaryResult.data;

    if (!summary.requiresPurchase) {
      return {
        success: true,
        data: {
          redirectTo:
            summary.targetType === "CHAPTER" && summary.chapterSlug
              ? `/read/${summary.bookSlug}/${summary.chapterSlug}`
              : `/books/${summary.bookSlug}`,
        },
        message: summary.isAlreadyOwned ? "Bạn đã sở hữu nội dung này" : "Nội dung miễn phí",
      };
    }

    const supabase = await createSupabaseServer();

    const payload = {
      user_id: userId,
      target_type: summary.targetType,
      book_id: summary.targetType === "BOOK" ? summary.targetId : null,
      chapter_id: summary.targetType === "CHAPTER" ? summary.targetId : null,
      amount_cents: summary.priceCents,
      currency: summary.currency,
      status: "COMPLETED" as const,
    };

    const { error } = await supabase.from("purchases").insert(payload);
    if (error) throw new Error(error.message);

    revalidatePath("/library");
    revalidatePath("/library/history");
    revalidatePath(`/books/${summary.bookSlug}`);
    if (summary.chapterSlug) {
      revalidatePath(`/read/${summary.bookSlug}/${summary.chapterSlug}`);
    }

    return {
      success: true,
      data: {
        redirectTo:
          summary.targetType === "CHAPTER" && summary.chapterSlug
            ? `/read/${summary.bookSlug}/${summary.chapterSlug}`
            : `/books/${summary.bookSlug}`,
      },
      message: "Thanh toán thành công",
    };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}
