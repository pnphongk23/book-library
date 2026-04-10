import { describe, it, expect } from "vitest";
import {
  validatePurchaseRequest,
  buildPurchasePayload,
  type PurchaseContext,
} from "@/lib/purchase-logic";

describe("validatePurchaseRequest", () => {
  const validCtx: PurchaseContext = {
    userId: "user-1",
    book: {
      id: "book-1",
      slug: "test-book",
      is_premium: true,
      is_published: true,
      book_price_cents: 50000,
    },
    existingPurchase: null,
  };

  it("returns success for valid premium book purchase", () => {
    const result = validatePurchaseRequest(validCtx);
    expect(result.success).toBe(true);
  });

  it("returns error when book is not premium", () => {
    const ctx = { ...validCtx, book: { ...validCtx.book, is_premium: false } };
    const result = validatePurchaseRequest(ctx);
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toContain("miễn phí");
  });

  it("returns error when book is not published", () => {
    const ctx = { ...validCtx, book: { ...validCtx.book, is_published: false } };
    const result = validatePurchaseRequest(ctx);
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toContain("không tìm thấy");
  });

  it("returns already-owned when purchase exists", () => {
    const ctx = { ...validCtx, existingPurchase: { id: "p-1" } };
    const result = validatePurchaseRequest(ctx);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.alreadyOwned).toBe(true);
      expect(result.data.redirectTo).toBe("/books/test-book");
    }
  });

  it("returns error when book_price_cents is null", () => {
    const ctx = { ...validCtx, book: { ...validCtx.book, book_price_cents: null } };
    const result = validatePurchaseRequest(ctx);
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toContain("giá");
  });
});

describe("buildPurchasePayload", () => {
  it("builds correct insert payload", () => {
    const payload = buildPurchasePayload("user-1", "book-1", 50000);
    expect(payload).toEqual({
      user_id: "user-1",
      book_id: "book-1",
      amount_cents: 50000,
      status: "COMPLETED",
      currency: "VND",
    });
  });
});
