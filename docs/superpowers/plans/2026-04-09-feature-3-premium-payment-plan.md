# Feature 3: Premium & Thanh Toán — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Simplify the purchase system to book-only 1-click purchase, remove /checkout page, enhance paywall and library UX.

**Architecture:** Refactor-in-place. DB migration simplifies `purchases` table (remove target_type, chapter_id, multi-status). Server actions rewritten to 3 focused functions. Paywall becomes the purchase point (1-click via client component). /checkout route deleted.

**Tech Stack:** Next.js 16 (App Router), Supabase (PostgreSQL + Auth + RLS), Zod, TypeScript, Vitest (new), Tailwind CSS 4, Lucide React icons.

---

## File Map

| Action | File | Responsibility |
|--------|------|----------------|
| Create | `supabase/migrations/004_feature3_simplify_purchases.sql` | DB migration: simplify purchases table |
| Create | `vitest.config.ts` | Vitest configuration |
| Create | `src/__tests__/lib/purchase-logic.test.ts` | Unit tests for purchase business logic |
| Create | `src/__tests__/lib/premium-access.test.ts` | Unit tests for access control logic |
| Create | `src/lib/purchase-logic.ts` | Pure purchase business logic (no Supabase) |
| Create | `src/components/premium/PurchaseButton.tsx` | Client component: 1-click purchase |
| Modify | `src/types/database.types.ts` | Remove PurchaseTargetType, PurchaseStatus, simplify Purchase |
| Modify | `src/types/index.ts` | Simplify UserPurchase |
| Modify | `src/server/actions/purchases.actions.ts` | Rewrite: purchaseBook, hasUserPurchasedBook, getUserPurchases |
| Modify | `src/lib/premium-access.ts` | Remove chapter_id from purchase check |
| Modify | `src/components/premium/PremiumPaywall.tsx` | Add book info props, embed PurchaseButton |
| Modify | `src/components/premium/AccessGateBanner.tsx` | Pass book info down to PremiumPaywall |
| Modify | `src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx` | Pass book info to AccessGateBanner |
| Modify | `src/app/(main)/books/[slug]/page.tsx` | Replace checkout refs with PurchaseButton |
| Modify | `src/app/(main)/library/page.tsx` | Add covers, author names, pagination |
| Delete | `src/app/(main)/checkout/page.tsx` | Remove checkout route |
| Delete | `src/app/(main)/checkout/submit-button.tsx` | Remove checkout submit |
| Delete | `src/app/(main)/checkout/loading.tsx` | Remove checkout loading |
| Delete | `src/app/(main)/checkout/error.tsx` | Remove checkout error |
| Delete | `src/components/checkout/CheckoutSummaryCard.tsx` | Remove checkout summary card |
| Delete | `src/components/premium/PurchaseCTAGroup.tsx` | Replace with PurchaseButton |

---

### Task 1: Setup Vitest & Test Infrastructure

**Files:**
- Create: `vitest.config.ts`
- Create: `src/__tests__/lib/purchase-logic.test.ts` (placeholder structure only)
- Modify: `package.json` (add vitest dev dep + test script)

- [ ] **Step 1: Install vitest**

```bash
npm install -D vitest @vitejs/plugin-react
```

- [ ] **Step 2: Create vitest.config.ts**

```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["src/__tests__/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

- [ ] **Step 3: Add test script to package.json**

In `package.json`, add to `"scripts"`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 4: Create smoke test to verify setup**

```ts
// src/__tests__/lib/purchase-logic.test.ts
import { describe, it, expect } from "vitest";

describe("purchase-logic", () => {
  it("vitest setup works", () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 5: Run test to verify setup works**

Run: `npm test`
Expected: 1 test PASS

- [ ] **Step 6: Commit**

```bash
git add vitest.config.ts package.json package-lock.json src/__tests__/
git commit -m "chore: setup vitest test infrastructure"
```

---

### Task 2: DB Migration — Simplify Purchases Table

**Files:**
- Create: `supabase/migrations/004_feature3_simplify_purchases.sql`

- [ ] **Step 1: Create migration file**

```sql
-- Migration 004: Feature 3 — Simplify purchases table
-- Removes CHAPTER purchase support, simplifies to BOOK-only with COMPLETED status.
-- Guarded with DO blocks for idempotent re-runs.

-- ============================================================
-- STEP 1: Clean up any CHAPTER purchases (data migration)
-- ============================================================
DELETE FROM purchases WHERE target_type = 'CHAPTER';

-- ============================================================
-- STEP 2: Drop column target_type
-- ============================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'purchases' AND column_name = 'target_type'
  ) THEN
    ALTER TABLE purchases DROP COLUMN target_type;
  END IF;
END $$;

-- ============================================================
-- STEP 3: Drop column chapter_id
-- ============================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'purchases' AND column_name = 'chapter_id'
  ) THEN
    ALTER TABLE purchases DROP COLUMN chapter_id;
  END IF;
END $$;

-- ============================================================
-- STEP 4: Drop column updated_at (COMPLETED is final)
-- ============================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'purchases' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE purchases DROP COLUMN updated_at;
  END IF;
END $$;

-- ============================================================
-- STEP 5: Make book_id NOT NULL
-- ============================================================
DO $$
BEGIN
  -- Remove any rows with NULL book_id (shouldn't exist after step 1)
  DELETE FROM purchases WHERE book_id IS NULL;

  -- Set NOT NULL constraint if not already
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'purchases' AND column_name = 'book_id' AND is_nullable = 'YES'
  ) THEN
    ALTER TABLE purchases ALTER COLUMN book_id SET NOT NULL;
  END IF;
END $$;

-- ============================================================
-- STEP 6: Add UNIQUE constraint (user_id, book_id)
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'purchases_user_id_book_id_key'
  ) THEN
    -- Delete duplicates keeping oldest purchase per (user_id, book_id)
    DELETE FROM purchases p1
    USING purchases p2
    WHERE p1.user_id = p2.user_id
      AND p1.book_id = p2.book_id
      AND p1.created_at > p2.created_at;

    ALTER TABLE purchases ADD CONSTRAINT purchases_user_id_book_id_key UNIQUE (user_id, book_id);
  END IF;
END $$;

-- ============================================================
-- STEP 7: Add composite index for fast access control check
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_purchases_user_book ON purchases(user_id, book_id);

-- ============================================================
-- STEP 8: Drop enum purchase_target_type if exists
-- ============================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'purchase_target_type') THEN
    DROP TYPE purchase_target_type;
  END IF;
END $$;

-- ============================================================
-- STEP 9: Update all existing purchases to COMPLETED
-- (cleanup before potential enum shrink)
-- ============================================================
UPDATE purchases SET status = 'COMPLETED' WHERE status != 'COMPLETED';
```

- [ ] **Step 2: Verify migration SQL syntax**

```bash
# Check SQL syntax by reading the file
cat supabase/migrations/004_feature3_simplify_purchases.sql | head -20
```

Expected: Clean SQL output, no syntax errors visible.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/004_feature3_simplify_purchases.sql
git commit -m "db: migration 004 — simplify purchases table for book-only purchase"
```

---

### Task 3: TypeScript Types Simplification

**Files:**
- Modify: `src/types/database.types.ts`
- Modify: `src/types/index.ts`

- [ ] **Step 1: Simplify database.types.ts**

In `src/types/database.types.ts`:

**Delete** these two type aliases:
```ts
export type PurchaseStatus = "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED";
export type PurchaseTargetType = "BOOK" | "CHAPTER";
```

**Replace** the `Purchase` interface with:
```ts
export interface Purchase {
  id: string;
  user_id: string;
  book_id: string;
  amount_cents: number;
  status: "COMPLETED";
  currency: string;
  created_at: string;
}
```

**Update** the `Database` interface — in `Enums`, remove:
```ts
      purchase_status: PurchaseStatus;
      purchase_target_type: PurchaseTargetType;
```

**Update** the `Database` interface — in `Tables.purchases`:
```ts
      purchases: {
        Row: Purchase;
        Insert: Omit<Purchase, "id" | "created_at"> & { id?: string };
        Update: Partial<Purchase>;
      };
```

- [ ] **Step 2: Simplify index.ts — UserPurchase**

In `src/types/index.ts`, **replace** the `UserPurchase` interface with:

```ts
/** User purchase with book info */
export interface UserPurchase {
  id: string;
  book_id: string;
  amount_cents: number;
  status: string;
  currency: string;
  created_at: string;
  books: {
    id: string;
    title: string;
    slug: string;
    cover_image_url: string | null;
    author_profiles: { pen_name: string } | null;
  };
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | head -30
```

Expected: Some errors from files that still import deleted types (purchases.actions.ts, checkout files). These will be fixed in subsequent tasks. The types themselves should be valid.

- [ ] **Step 4: Commit**

```bash
git add src/types/database.types.ts src/types/index.ts
git commit -m "types: simplify Purchase — remove target_type, chapter_id, multi-status"
```

---

### Task 4: Pure Purchase Business Logic + Tests (TDD)

**Files:**
- Create: `src/lib/purchase-logic.ts`
- Modify: `src/__tests__/lib/purchase-logic.test.ts`

- [ ] **Step 1: Write failing tests for validatePurchaseRequest**

Replace the content of `src/__tests__/lib/purchase-logic.test.ts`:

```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — cannot resolve `@/lib/purchase-logic`

- [ ] **Step 3: Implement purchase-logic.ts**

```ts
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
  };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: All 6 tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/purchase-logic.ts src/__tests__/lib/purchase-logic.test.ts
git commit -m "feat: pure purchase business logic with TDD tests"
```

---

### Task 5: Access Control Logic + Tests (TDD)

**Files:**
- Create: `src/__tests__/lib/premium-access.test.ts`
- Create: `src/lib/access-control-logic.ts`

- [ ] **Step 1: Write failing tests for checkAccess pure function**

```ts
// src/__tests__/lib/premium-access.test.ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — cannot resolve `@/lib/access-control-logic`

- [ ] **Step 3: Implement access-control-logic.ts**

```ts
// src/lib/access-control-logic.ts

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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: All 12 tests PASS (6 from Task 4 + 6 from Task 5)

- [ ] **Step 5: Commit**

```bash
git add src/lib/access-control-logic.ts src/__tests__/lib/premium-access.test.ts
git commit -m "feat: pure access control logic with TDD tests (6 matrix combos)"
```

---

### Task 6: Refactor premium-access.ts — Use Pure Logic

**Files:**
- Modify: `src/lib/premium-access.ts`

- [ ] **Step 1: Rewrite premium-access.ts**

Replace the entire content of `src/lib/premium-access.ts`:

```ts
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
```

- [ ] **Step 2: Run tests to verify nothing broke**

Run: `npm test`
Expected: All 12 tests PASS

- [ ] **Step 3: Verify TypeScript compiles for this file**

```bash
npx tsc --noEmit 2>&1 | grep "premium-access" || echo "No errors in premium-access.ts"
```

Expected: No errors for premium-access.ts

- [ ] **Step 4: Commit**

```bash
git add src/lib/premium-access.ts
git commit -m "refactor: premium-access uses pure checkAccess logic, remove chapter_id purchase check"
```

---

### Task 7: Rewrite purchases.actions.ts

**Files:**
- Modify: `src/server/actions/purchases.actions.ts`

- [ ] **Step 1: Rewrite purchases.actions.ts**

Replace the entire content of `src/server/actions/purchases.actions.ts`:

```ts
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
```

- [ ] **Step 2: Verify TypeScript compiles for actions file**

```bash
npx tsc --noEmit 2>&1 | grep "purchases.actions" || echo "No errors in purchases.actions.ts"
```

Expected: No errors (some errors may remain in checkout files — will be deleted in Task 10)

- [ ] **Step 3: Run existing tests**

Run: `npm test`
Expected: All 12 tests still PASS

- [ ] **Step 4: Commit**

```bash
git add src/server/actions/purchases.actions.ts
git commit -m "feat: rewrite purchases.actions — purchaseBook, hasUserPurchasedBook, simplified getUserPurchases"
```

---

### Task 8: PurchaseButton Client Component

**Files:**
- Create: `src/components/premium/PurchaseButton.tsx`

- [ ] **Step 1: Create PurchaseButton.tsx**

```tsx
// src/components/premium/PurchaseButton.tsx
"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { purchaseBook } from "@/server/actions/purchases.actions";
import { formatPrice } from "@/lib/utils";
import { Crown, Check, AlertCircle, Loader2 } from "lucide-react";

type PurchaseButtonProps = {
  bookId: string;
  priceCents: number;
};

export default function PurchaseButton({ bookId, priceCents }: PurchaseButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handlePurchase = () => {
    setError(null);
    startTransition(async () => {
      const result = await purchaseBook(bookId);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setSuccessMessage(result.message ?? "Mua thành công!");

      // Redirect after brief delay so user sees success message
      setTimeout(() => {
        router.push(result.data.redirectTo);
        router.refresh();
      }, 800);
    });
  };

  if (successMessage) {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-emerald-500/20 px-4 py-2 text-emerald-300">
        <Check className="h-5 w-5" />
        <span className="text-sm font-medium">{successMessage}</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        onClick={handlePurchase}
        disabled={isPending}
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 px-6 py-3 font-semibold text-white shadow-lg transition hover:from-violet-600 hover:to-cyan-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Đang xử lý...
          </>
        ) : (
          <>
            <Crown className="h-4 w-4" />
            Mua ngay {formatPrice(priceCents)}
          </>
        )}
      </button>
      {error ? (
        <div className="flex items-center gap-2 text-sm text-red-400">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | grep "PurchaseButton" || echo "No errors in PurchaseButton.tsx"
```

Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add src/components/premium/PurchaseButton.tsx
git commit -m "feat: PurchaseButton client component — 1-click purchase with loading/success/error states"
```

---

### Task 9: Refactor PremiumPaywall + AccessGateBanner

**Files:**
- Modify: `src/components/premium/PremiumPaywall.tsx`
- Modify: `src/components/premium/AccessGateBanner.tsx`

- [ ] **Step 1: Rewrite PremiumPaywall.tsx**

Replace the entire content of `src/components/premium/PremiumPaywall.tsx`:

```tsx
import { Lock, BookOpen } from "lucide-react";
import Button from "@/components/ui/Button";
import PurchaseButton from "@/components/premium/PurchaseButton";
import { formatPrice } from "@/lib/utils";

type PremiumPaywallProps = {
  bookId: string;
  bookTitle: string;
  bookDescription?: string | null;
  priceCents: number;
  freePreviewCount?: number;
  isLoggedIn: boolean;
  currentPath: string;
};

export function PremiumPaywall({
  bookId,
  bookTitle,
  bookDescription,
  priceCents,
  freePreviewCount,
  isLoggedIn,
  currentPath,
}: PremiumPaywallProps) {
  const loginHref = `/auth/login?callbackUrl=${encodeURIComponent(currentPath)}`;

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-violet-400/40 bg-gradient-to-br from-violet-900/30 to-cyan-900/20 p-8 backdrop-blur-xl">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-200">
        <Lock className="h-7 w-7" />
      </div>

      <h2 className="text-center text-2xl font-semibold text-gray-100">{bookTitle}</h2>

      {bookDescription ? (
        <p className="mt-2 line-clamp-3 text-center text-gray-300">{bookDescription}</p>
      ) : null}

      <div className="mt-4 text-center">
        <span className="text-2xl font-bold text-amber-200">{formatPrice(priceCents)}</span>
      </div>

      {freePreviewCount && freePreviewCount > 0 ? (
        <p className="mt-3 flex items-center justify-center gap-2 text-sm text-cyan-300">
          <BookOpen className="h-4 w-4" />
          Bạn có thể đọc thử {freePreviewCount} chương miễn phí trước khi mua
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {isLoggedIn ? (
          <PurchaseButton bookId={bookId} priceCents={priceCents} />
        ) : (
          <Button href={loginHref} variant="secondary">
            Đăng nhập để mua
          </Button>
        )}
      </div>
    </div>
  );
}

export default PremiumPaywall;
```

- [ ] **Step 2: Rewrite AccessGateBanner.tsx**

Replace the entire content of `src/components/premium/AccessGateBanner.tsx`:

```tsx
import PremiumPaywall from "@/components/premium/PremiumPaywall";

type AccessGateBannerProps = {
  reason: string;
  bookId: string;
  bookTitle: string;
  bookDescription?: string | null;
  priceCents: number;
  freePreviewCount?: number;
  isLoggedIn: boolean;
  currentPath: string;
};

export default function AccessGateBanner({
  bookId,
  bookTitle,
  bookDescription,
  priceCents,
  freePreviewCount,
  isLoggedIn,
  currentPath,
}: AccessGateBannerProps) {
  return (
    <PremiumPaywall
      bookId={bookId}
      bookTitle={bookTitle}
      bookDescription={bookDescription}
      priceCents={priceCents}
      freePreviewCount={freePreviewCount}
      isLoggedIn={isLoggedIn}
      currentPath={currentPath}
    />
  );
}
```

- [ ] **Step 3: Verify TypeScript compiles for modified components**

```bash
npx tsc --noEmit 2>&1 | grep -E "PremiumPaywall|AccessGateBanner" || echo "No errors"
```

Expected: Some errors may appear in reader page (needs updated props) — fixed in Task 11.

- [ ] **Step 4: Commit**

```bash
git add src/components/premium/PremiumPaywall.tsx src/components/premium/AccessGateBanner.tsx
git commit -m "refactor: PremiumPaywall with book info + 1-click PurchaseButton, update AccessGateBanner"
```

---

### Task 10: Delete /checkout Route + Unused Components

**Files:**
- Delete: `src/app/(main)/checkout/page.tsx`
- Delete: `src/app/(main)/checkout/submit-button.tsx`
- Delete: `src/app/(main)/checkout/loading.tsx`
- Delete: `src/app/(main)/checkout/error.tsx`
- Delete: `src/components/checkout/CheckoutSummaryCard.tsx`
- Delete: `src/components/premium/PurchaseCTAGroup.tsx`

- [ ] **Step 1: Delete checkout route and components**

```bash
rm -rf src/app/\(main\)/checkout/
rm -f src/components/checkout/CheckoutSummaryCard.tsx
rmdir src/components/checkout/ 2>/dev/null || true
rm -f src/components/premium/PurchaseCTAGroup.tsx
```

- [ ] **Step 2: Verify no dangling imports**

```bash
npx tsc --noEmit 2>&1 | grep -E "checkout|PurchaseCTAGroup|getCheckoutSummary" || echo "No dangling refs"
```

Expected: May show errors in `src/app/(main)/books/[slug]/page.tsx` — fixed in Task 11.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "cleanup: delete /checkout route, CheckoutSummaryCard, PurchaseCTAGroup"
```

---

### Task 11: Update Reader Page + Book Detail Page

**Files:**
- Modify: `src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx`
- Modify: `src/app/(main)/books/[slug]/page.tsx`

- [ ] **Step 1: Update reader page to pass new props to AccessGateBanner**

Replace the entire content of `src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import { getChapterForReading } from "@/server/actions/chapters.actions";
import { getUserProfile } from "@/server/actions/users.actions";
import { checkChapterAccess } from "@/lib/premium-access";
import MarkdownRenderer from "@/components/reader/MarkdownRenderer";
import PdfReader from "@/components/reader/PdfReader";
import Card from "@/components/ui/Card";
import ReaderTopBar from "@/components/reader/ReaderTopBar";
import AccessGateBanner from "@/components/premium/AccessGateBanner";
import SaveProgressButton from "./save-progress-button";
import { createSupabaseServer } from "@/lib/supabase/server";

type ReaderPageProps = {
  params: Promise<{ bookSlug: string; chapterSlug: string }>;
};

export default async function ReaderPage({ params }: ReaderPageProps) {
  const { bookSlug, chapterSlug } = await params;

  const result = await getChapterForReading(bookSlug, chapterSlug);
  if (!result.success) notFound();

  const chapter = result.data;
  const profileResult = await getUserProfile();
  const userId = profileResult.success ? profileResult.data.id : null;
  const access = await checkChapterAccess(userId, chapter.id);
  const book = chapter.books;

  // Count free preview chapters for paywall info
  let freePreviewCount = 0;
  if (!access.allowed) {
    const supabase = await createSupabaseServer();
    const { count } = await supabase
      .from("chapters")
      .select("id", { count: "exact", head: true })
      .eq("book_id", book.id)
      .eq("is_free_preview", true)
      .eq("is_published", true);
    freePreviewCount = count ?? 0;
  }

  return (
    <div className="space-y-6">
      <ReaderTopBar
        chapterTitle={chapter.title}
        bookTitle={book.title}
        bookSlug={book.slug}
        progressPercent={0}
      />

      {!access.allowed ? (
        <AccessGateBanner
          reason={access.reason}
          bookId={book.id}
          bookTitle={book.title}
          bookDescription={null}
          priceCents={book.is_premium ? (book as unknown as { book_price_cents: number | null }).book_price_cents ?? 0 : 0}
          freePreviewCount={freePreviewCount}
          isLoggedIn={Boolean(userId)}
          currentPath={`/read/${bookSlug}/${chapterSlug}`}
        />
      ) : chapter.content_markdown ? (
        <>
          <Card className="p-6">
            <MarkdownRenderer content={chapter.content_markdown} />
          </Card>
          {userId ? (
            <div className="flex justify-end">
              <SaveProgressButton bookId={book.id} chapterId={chapter.id} defaultPercent={100} />
            </div>
          ) : null}
        </>
      ) : chapter.pdf_file_url ? (
        <>
          <PdfReader url={chapter.pdf_file_url} title={chapter.title} />
          {userId ? (
            <div className="flex justify-end">
              <SaveProgressButton bookId={book.id} chapterId={chapter.id} defaultPercent={100} />
            </div>
          ) : null}
        </>
      ) : (
        <Card className="p-6 text-gray-300">Nội dung chương đang được cập nhật.</Card>
      )}
    </div>
  );
}
```

Note: The `book` object from `getChapterForReading` may not include `book_price_cents`. Check the `ChapterContent` type — if `book_price_cents` is not in the `books` field, we need to cast. The implementation above uses a safe cast with fallback to 0.

- [ ] **Step 2: Update book detail page — replace checkout refs with PurchaseButton**

Replace the entire content of `src/app/(main)/books/[slug]/page.tsx`:

```tsx
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBookDetailBySlug } from "@/server/actions/books.actions";
import { hasUserPurchasedBook } from "@/server/actions/purchases.actions";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import ReviewList from "@/components/books/ReviewList";
import ReviewForm from "@/components/books/ReviewForm";
import PurchaseButton from "@/components/premium/PurchaseButton";
import { formatDate, formatPrice } from "@/lib/utils";

type BookDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function BookDetailPage({ params }: BookDetailPageProps) {
  const { slug } = await params;
  const result = await getBookDetailBySlug(slug);

  if (!result.success) notFound();

  const book = result.data;
  const chapters = (book.chapters ?? []).filter((chapter) => chapter.is_published);
  const reviews = book.reviews ?? [];
  const author = book.author_profiles;

  const isOwned = await hasUserPurchasedBook(book.id);
  const requiresPurchase = Boolean(book.is_premium) && !isOwned;

  return (
    <div className="space-y-10">
      <section className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="overflow-hidden p-4">
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-gray-800/60">
            {book.cover_image_url ? (
              <Image src={book.cover_image_url} alt={book.title} fill className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-500">Không có ảnh bìa</div>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {book.is_premium ? <Badge variant="premium">Premium</Badge> : <Badge variant="free">Miễn phí</Badge>}
            {isOwned ? <Badge variant="published">Đã sở hữu</Badge> : null}
            <Badge variant={book.is_published ? "published" : "draft"}>
              {book.is_published ? "Đã xuất bản" : "Bản nháp"}
            </Badge>
          </div>

          <h1 className="text-3xl font-bold text-gray-100">{book.title}</h1>
          <p className="mt-2 text-gray-300">Tác giả: {author?.pen_name}</p>
          <p className="mt-4 whitespace-pre-line text-gray-300">{book.description || "Chưa có mô tả."}</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-gray-800/40 p-4">
              <p className="text-sm text-gray-400">Giá</p>
              <p className="text-lg font-semibold text-amber-200">
                {book.is_premium && book.book_price_cents ? formatPrice(book.book_price_cents) : "Miễn phí"}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-gray-800/40 p-4">
              <p className="text-sm text-gray-400">Ngày xuất bản</p>
              <p className="text-lg font-semibold text-gray-100">{book.published_at ? formatDate(book.published_at) : "Chưa cập nhật"}</p>
            </div>
          </div>

          <div className="mt-6">
            {requiresPurchase ? (
              <PurchaseButton bookId={book.id} priceCents={book.book_price_cents ?? 0} />
            ) : (
              <Button href={chapters[0] ? `/read/${book.slug}/${chapters[0].slug}` : `/books/${book.slug}`}>
                {isOwned ? "Tiếp tục đọc" : "Đọc ngay"}
              </Button>
            )}
          </div>
        </Card>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold">Danh sách chương</h2>
        {chapters.length === 0 ? (
          <Card className="p-6 text-gray-300">Chưa có chương khả dụng.</Card>
        ) : (
          <div className="space-y-3">
            {chapters.map((chapter) => (
              <Link
                key={chapter.id}
                href={`/read/${book.slug}/${chapter.slug}`}
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-gray-900/50 p-4 transition hover:border-violet-400/50"
              >
                <div>
                  <p className="font-medium text-gray-100">Chương {chapter.chapter_order}: {chapter.title}</p>
                </div>
                <div className="flex gap-2">
                  {chapter.is_free_preview ? <Badge variant="free">Xem trước</Badge> : null}
                  {chapter.is_premium ? <Badge variant="premium">Premium</Badge> : null}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold">Đánh giá ({reviews.length})</h2>
        <ReviewList reviews={reviews} />
        <Card className="mt-6 p-6">
          <h3 className="mb-4 text-lg font-semibold">Viết đánh giá</h3>
          <ReviewForm bookId={book.id} />
        </Card>
      </section>
    </div>
  );
}
```

- [ ] **Step 3: Verify full TypeScript compilation**

```bash
npx tsc --noEmit 2>&1 | head -20
```

Expected: No errors (or only unrelated warnings)

- [ ] **Step 4: Run all tests**

Run: `npm test`
Expected: All 12 tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/app/\(main\)/read/ src/app/\(main\)/books/
git commit -m "feat: update reader + book detail pages — pass book info to paywall, replace checkout with PurchaseButton"
```

---

### Task 12: Enhance Library Page

**Files:**
- Modify: `src/app/(main)/library/page.tsx`

- [ ] **Step 1: Rewrite library page with covers, author, pagination**

Replace the entire content of `src/app/(main)/library/page.tsx`:

```tsx
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserPurchases } from "@/server/actions/purchases.actions";
import { getUserReadingProgress } from "@/server/actions/reading-progress.actions";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ProgressBar from "@/components/ui/ProgressBar";
import ProgressChip from "@/components/ui/ProgressChip";
import Pagination from "@/components/ui/Pagination";
import type { UserPurchase, UserReadingProgress } from "@/types";
import { formatDate, formatPrice } from "@/lib/utils";

const ITEMS_PER_PAGE = 12;

type LibraryPageProps = {
  searchParams: Promise<{ page?: string }>;
};

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const params = await searchParams;
  const currentPage = Math.max(1, parseInt(params.page ?? "1", 10) || 1);

  const [purchasesResult, progressResult] = await Promise.all([
    getUserPurchases(),
    getUserReadingProgress(),
  ]);

  if (!purchasesResult.success || !progressResult.success) {
    redirect("/auth/login");
  }

  const allPurchases: UserPurchase[] = purchasesResult.data;
  const progresses: UserReadingProgress[] = progressResult.data;

  // Pagination
  const totalPages = Math.max(1, Math.ceil(allPurchases.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
  const purchases = allPurchases.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  // Build progress lookup by book slug
  const progressByBookSlug = new Map<string, UserReadingProgress>();
  for (const p of progresses) {
    if (p.books?.slug) {
      progressByBookSlug.set(p.books.slug, p);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Thư viện của tôi</h1>
        <Button href="/library/history" variant="ghost">Lịch sử đọc →</Button>
      </div>

      <section>
        <h2 className="mb-4 text-2xl font-semibold">Sách đã mua ({allPurchases.length})</h2>

        {allPurchases.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-gray-300">Bạn chưa mua sách nào.</p>
            <Button href="/books" variant="secondary" className="mt-4">Khám phá sách</Button>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {purchases.map((purchase) => {
                const book = purchase.books;
                const bookSlug = book?.slug;
                const progress = bookSlug ? progressByBookSlug.get(bookSlug) : null;
                const continueHref = progress?.chapters?.slug && bookSlug
                  ? `/read/${bookSlug}/${progress.chapters.slug}`
                  : bookSlug
                    ? `/books/${bookSlug}`
                    : null;

                return (
                  <Card key={purchase.id} className="overflow-hidden transition hover:border-violet-400/50">
                    {/* Cover image */}
                    <div className="relative aspect-[3/4] w-full bg-gray-800/60">
                      {book?.cover_image_url ? (
                        <Image
                          src={book.cover_image_url}
                          alt={book?.title ?? "Sách"}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-gray-500">
                          Không có ảnh bìa
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-4">
                      <p className="font-medium text-gray-100 line-clamp-2">{book?.title ?? "Nội dung"}</p>
                      <p className="mt-1 text-sm text-gray-400">
                        {(book?.author_profiles as unknown as { pen_name?: string })?.pen_name ?? "Tác giả"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Mua ngày {formatDate(purchase.created_at)} · {formatPrice(purchase.amount_cents)}
                      </p>

                      {/* Reading progress */}
                      {progress ? (
                        <div className="mt-3">
                          <div className="mb-1 flex items-center justify-between">
                            <span className="text-xs text-gray-400">
                              Đang đọc: {progress.chapters?.title ?? ""}
                            </span>
                            <ProgressChip percent={progress.percent} />
                          </div>
                          <ProgressBar percent={progress.percent} />
                        </div>
                      ) : null}

                      {/* CTA */}
                      <div className="mt-3">
                        {continueHref ? (
                          <Link
                            href={continueHref}
                            className="inline-block rounded-lg bg-violet-500/20 px-3 py-1.5 text-sm font-medium text-violet-300 transition hover:bg-violet-500/30"
                          >
                            {progress ? "Tiếp tục đọc" : "Bắt đầu đọc"}
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 ? (
              <div className="mt-6">
                <Pagination
                  currentPage={safePage}
                  totalPages={totalPages}
                  baseUrl="/library"
                />
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | grep "library/page" || echo "No errors in library page"
```

Expected: No errors

- [ ] **Step 3: Run all tests**

Run: `npm test`
Expected: All 12 tests PASS

- [ ] **Step 4: Commit**

```bash
git add src/app/\(main\)/library/page.tsx
git commit -m "feat: enhance library page — book covers, author names, reading progress, pagination"
```

---

### Task 13: Final Verification & Build Check

**Files:** None — verification only

- [ ] **Step 1: Run all unit tests**

```bash
npm test
```

Expected: All 12 tests PASS

- [ ] **Step 2: TypeScript full compilation check**

```bash
npx tsc --noEmit
```

Expected: 0 errors

- [ ] **Step 3: ESLint check**

```bash
npm run lint 2>&1 | tail -10
```

Expected: No critical errors

- [ ] **Step 4: Next.js build check**

```bash
npm run build 2>&1 | tail -20
```

Expected: Build succeeds

- [ ] **Step 5: Verify no dangling imports to deleted files**

```bash
grep -r "checkout" src/ --include="*.tsx" --include="*.ts" -l 2>/dev/null || echo "No checkout refs"
grep -r "PurchaseCTAGroup" src/ --include="*.tsx" --include="*.ts" -l 2>/dev/null || echo "No PurchaseCTAGroup refs"
grep -r "getCheckoutSummary" src/ --include="*.tsx" --include="*.ts" -l 2>/dev/null || echo "No getCheckoutSummary refs"
grep -r "completeCheckout" src/ --include="*.tsx" --include="*.ts" -l 2>/dev/null || echo "No completeCheckout refs"
grep -r "CheckoutSummary" src/ --include="*.tsx" --include="*.ts" -l 2>/dev/null || echo "No CheckoutSummary refs"
grep -r "target_type" src/ --include="*.tsx" --include="*.ts" -l 2>/dev/null || echo "No target_type refs"
grep -r "PurchaseTargetType" src/ --include="*.tsx" --include="*.ts" -l 2>/dev/null || echo "No PurchaseTargetType refs"
```

Expected: All report "No ... refs"

- [ ] **Step 6: Final commit — plan complete**

```bash
git add -A
git commit -m "feat(feature-3): Premium & Payment — complete refactor

- Migration 004: simplify purchases (book-only, COMPLETED-only, UNIQUE constraint)
- Types: remove PurchaseTargetType, PurchaseStatus multi-values
- Actions: purchaseBook() 1-click, hasUserPurchasedBook(), simplified getUserPurchases()
- Access control: pure logic + Supabase adapter, only check book_id
- UI: PurchaseButton on paywall, enhanced library with covers/pagination
- Deleted: /checkout route, CheckoutSummaryCard, PurchaseCTAGroup

Covers: FR-301→FR-306, NFR-301→NFR-305, SC-301→SC-306, 6 edge cases"
```
