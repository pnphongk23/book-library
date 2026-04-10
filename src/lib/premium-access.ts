import { createSupabaseServer } from "@/lib/supabase/server";
import { checkAccess } from "@/lib/access-control-logic";

/**
 * Check if a user can read a specific chapter.
 * Delegates business rules to pure checkAccess() function.
 * This function handles Supabase queries only.
 */
export async function checkChapterAccess(
  userId: string | null,
  chapterId: string,
): Promise<{ allowed: boolean; canAccess: boolean; reason: string }> {
  if (!chapterId) {
    return { allowed: false, canAccess: false, reason: "Thiếu chapterId" };
  }

  const supabase = await createSupabaseServer();

  // Fetch chapter + book info
  const { data: chapter } = await supabase
    .from("chapters")
    .select("id, is_premium, is_free_preview, book_id, books!inner(is_premium)")
    .eq("id", chapterId)
    .single();

  if (!chapter) {
    return { allowed: false, canAccess: false, reason: "Không tìm thấy chương" };
  }

  const book = chapter.books as unknown as { is_premium: boolean };

  // Check purchase if user is logged in and chapter is premium
  let hasPurchase = false;
  if (userId && book.is_premium && chapter.is_premium && !chapter.is_free_preview) {
    const { data: purchase } = await supabase
      .from("purchases")
      .select("id")
      .eq("user_id", userId)
      .eq("book_id", chapter.book_id)
      .eq("status", "COMPLETED")
      .limit(1)
      .maybeSingle();

    hasPurchase = Boolean(purchase);
  }

  const result = checkAccess({
    chapter: { is_free_preview: chapter.is_free_preview, is_premium: chapter.is_premium },
    book: { is_premium: book.is_premium },
    userId,
    hasPurchase,
  });

  return { allowed: result.allowed, canAccess: result.allowed, reason: result.reason };
}
