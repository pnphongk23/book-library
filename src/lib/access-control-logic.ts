export type AccessContext = {
  chapter: { is_free_preview: boolean; is_premium: boolean };
  book: { is_premium: boolean };
  userId: string | null;
  hasPurchase: boolean;
};

export type AccessResult = {
  allowed: boolean;
  reason: string;
};

export function checkAccess(ctx: AccessContext): AccessResult {
  // Rule 1: Free preview → always allow
  if (ctx.chapter.is_free_preview) {
    return { allowed: true, reason: "Chương xem trước miễn phí" };
  }

  // Rule 2: Book is FREE → all chapters free
  if (!ctx.book.is_premium) {
    return { allowed: true, reason: "Sách/chương miễn phí" };
  }

  // Rule 3: Premium book, premium chapter — need auth
  if (!ctx.userId) {
    return { allowed: false, reason: "Vui lòng đăng nhập để tiếp tục" };
  }

  // Rule 4: Check purchase
  if (ctx.hasPurchase) {
    return { allowed: true, reason: "Đã có quyền truy cập" };
  }

  return { allowed: false, reason: "Bạn chưa mua sách này" };
}
