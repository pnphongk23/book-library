import { describe, it, expect } from "vitest";
import { checkAccess, type AccessContext } from "@/lib/access-control-logic";

describe("checkAccess", () => {
  it("allows free preview chapter for anyone", () => {
    const result = checkAccess({
      chapter: { is_free_preview: true, is_premium: true },
      book: { is_premium: true },
      userId: null,
      hasPurchase: false,
    });
    expect(result.allowed).toBe(true);
    expect(result.reason).toContain("miễn phí");
  });

  it("allows any chapter in FREE book", () => {
    const result = checkAccess({
      chapter: { is_free_preview: false, is_premium: false },
      book: { is_premium: false },
      userId: null,
      hasPurchase: false,
    });
    expect(result.allowed).toBe(true);
  });

  it("blocks guest on premium chapter", () => {
    const result = checkAccess({
      chapter: { is_free_preview: false, is_premium: true },
      book: { is_premium: true },
      userId: null,
      hasPurchase: false,
    });
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("đăng nhập");
  });

  it("blocks reader without purchase on premium chapter", () => {
    const result = checkAccess({
      chapter: { is_free_preview: false, is_premium: true },
      book: { is_premium: true },
      userId: "user-1",
      hasPurchase: false,
    });
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("mua");
  });

  it("allows reader with purchase on premium chapter", () => {
    const result = checkAccess({
      chapter: { is_free_preview: false, is_premium: true },
      book: { is_premium: true },
      userId: "user-1",
      hasPurchase: true,
    });
    expect(result.allowed).toBe(true);
    expect(result.reason).toContain("quyền truy cập");
  });

  it("allows premium chapter in FREE book (edge case)", () => {
    const result = checkAccess({
      chapter: { is_free_preview: false, is_premium: true },
      book: { is_premium: false },
      userId: null,
      hasPurchase: false,
    });
    expect(result.allowed).toBe(true);
    expect(result.reason).toContain("miễn phí");
  });
});
