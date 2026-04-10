// src/lib/purchase-logic.ts

type ValidationSuccess = {
  success: true;
  data: { alreadyOwned: boolean; redirectTo: string };
};
type ValidationError = { success: false; error: string };
type ValidationResult = ValidationSuccess | ValidationError;

export type PurchaseContext = {
  userId: string;
  book: {
    id: string;
    slug: string;
    is_premium: boolean;
    is_published: boolean;
    book_price_cents: number | null;
  };
  existingPurchase: { id: string } | null;
};

export function validatePurchaseRequest(ctx: PurchaseContext): ValidationResult {
  const { book, existingPurchase } = ctx;

  if (!book.is_published) {
    return { success: false, error: "Sách không tìm thấy hoặc chưa xuất bản" };
  }

  if (!book.is_premium) {
    return { success: false, error: "Sách này miễn phí, không cần mua" };
  }

  if (book.book_price_cents === null || book.book_price_cents <= 0) {
    return { success: false, error: "Sách chưa được thiết lập giá" };
  }

  if (existingPurchase) {
    return {
      success: true,
      data: { alreadyOwned: true, redirectTo: `/books/${book.slug}` },
    };
  }

  return {
    success: true,
    data: { alreadyOwned: false, redirectTo: `/books/${book.slug}` },
  };
}

export type PurchasePayload = {
  user_id: string;
  book_id: string;
  amount_cents: number;
  status: "COMPLETED";
  currency: string;
  target_type: "BOOK";
};

export function buildPurchasePayload(
  userId: string,
  bookId: string,
  amountCents: number,
): PurchasePayload {
  return {
    user_id: userId,
    book_id: bookId,
    amount_cents: amountCents,
    status: "COMPLETED",
    currency: "VND",
    target_type: "BOOK",
  };
}
