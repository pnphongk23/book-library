import { createSupabaseServer } from "@/lib/supabase/server";

/**
 * Kiểm tra người dùng có quyền đọc chapter hay không.
 * Luật:
 * 1) Chapter free preview → cho đọc.
 * 2) Sách không premium → cho đọc.
 * 3) Có purchase COMPLETED cho chapter hoặc cả book → cho đọc.
 * 4) Còn lại → chặn.
 */
export async function checkChapterAccess(
  userId: string | null,
  chapterId: string,
): Promise<{ allowed: boolean; canAccess: boolean; reason: string }>;
export async function checkChapterAccess(input: {
  userId: string | null | undefined;
  chapterId: string;
}): Promise<{ allowed: boolean; canAccess: boolean; reason: string }>;
export async function checkChapterAccess(
  inputOrUserId: { userId: string | null | undefined; chapterId: string } | string | null,
  maybeChapterId?: string,
): Promise<{ allowed: boolean; canAccess: boolean; reason: string }> {
  const userId =
    typeof inputOrUserId === "object" && inputOrUserId !== null
      ? (inputOrUserId.userId ?? null)
      : (inputOrUserId ?? null);
  const chapterId =
    typeof inputOrUserId === "object" && inputOrUserId !== null
      ? inputOrUserId.chapterId
      : (maybeChapterId ?? "");

  if (!chapterId) {
    return { allowed: false, canAccess: false, reason: "Thiếu chapterId" };
  }

  const supabase = await createSupabaseServer();

  const { data: chapter } = await supabase
    .from("chapters")
    .select("id, is_premium, is_free_preview, book_id, books!inner(is_premium)")
    .eq("id", chapterId)
    .single();

  if (!chapter) {
    return { allowed: false, canAccess: false, reason: "Không tìm thấy chương" };
  }

  if (chapter.is_free_preview) {
    return { allowed: true, canAccess: true, reason: "Chương xem trước miễn phí" };
  }

  const books = chapter.books as unknown as { is_premium: boolean } | null;
  if (!books?.is_premium && !chapter.is_premium) {
    return { allowed: true, canAccess: true, reason: "Sách/chương miễn phí" };
  }

  if (!userId) {
    return { allowed: false, canAccess: false, reason: "Vui lòng đăng nhập để tiếp tục" };
  }

  const { data: purchase } = await supabase
    .from("purchases")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "COMPLETED")
    .or(`chapter_id.eq.${chapter.id},book_id.eq.${chapter.book_id}`)
    .limit(1)
    .maybeSingle();

  if (!purchase) {
    return {
      allowed: false,
      canAccess: false,
      reason: "Bạn chưa mua chương hoặc sách này",
    };
  }

  return { allowed: true, canAccess: true, reason: "Đã có quyền truy cập" };
}
