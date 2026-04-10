# Implementation Design: Feature 3 — Premium & Thanh Toán (Refactor)

**Spec source**: `docs/specs/feature-3-premium-thanh-toan.md`  
**Created**: 2026-04-09  
**Status**: Approved  
**Covers**: FR-301 → FR-306, NFR-301 → NFR-305, SC-301 → SC-306, 6 Edge Cases  
**Approach**: Refactor-in-place — simplify existing codebase to match spec

---

## Overview

Codebase hiện tại đã có skeleton cho purchase flow, paywall, library page. Tuy nhiên code hỗ trợ cả BOOK + CHAPTER purchase, 4 statuses, và trang `/checkout` riêng biệt. Spec yêu cầu đơn giản hóa triệt để: chỉ mua cả sách, 1-click trên paywall, status chỉ COMPLETED.

Design này mô tả 6 nhóm thay đổi cần thực hiện.

---

## 1. DB Migration 004: Simplify Purchases Table

### Vấn đề

Bảng `purchases` có `target_type` (BOOK/CHAPTER), `chapter_id` (nullable), 4 statuses (PENDING/COMPLETED/FAILED/REFUNDED), không có UNIQUE constraint. Spec chỉ cần mua cả sách, COMPLETED only, ngăn mua trùng.

### Migration steps (guarded DO block)

```sql
-- 1. Delete any CHAPTER purchases (data cleanup)
-- 2. Drop column: target_type
-- 3. Drop column: chapter_id
-- 4. Drop column: updated_at (COMPLETED is final)
-- 5. Make book_id NOT NULL
-- 6. Add UNIQUE(user_id, book_id)
-- 7. Add INDEX(user_id, book_id) for fast access check
-- 8. Drop enum: purchase_target_type
-- 9. Shrink purchase_status → single value COMPLETED
```

### After (purchases table)

| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID PK | DEFAULT gen_random_uuid() |
| user_id | UUID NOT NULL | FK → profiles ON DELETE CASCADE |
| book_id | UUID NOT NULL | FK → books ON DELETE SET NULL |
| amount_cents | INTEGER NOT NULL | |
| status | purchase_status | DEFAULT 'COMPLETED' |
| currency | VARCHAR(10) | DEFAULT 'VND' |
| created_at | TIMESTAMPTZ | DEFAULT now() |

**Constraints**: UNIQUE(user_id, book_id)  
**Indexes**: idx_purchases_user_book(user_id, book_id)

### Files

- Tạo: `supabase/migrations/004_feature3_simplify_purchases.sql`

---

## 2. TypeScript Types Simplification

### Changes in `src/types/database.types.ts`

- DELETE: `PurchaseTargetType` type
- DELETE: `PurchaseStatus` type (4 values)
- SIMPLIFY `Purchase` interface:
  - Remove: `target_type`, `chapter_id`, `updated_at`
  - Change: `book_id` from `string | null` → `string`
  - Change: `status` from `PurchaseStatus` → `"COMPLETED"` literal
- Remove from `Database.Enums`: `purchase_status`, `purchase_target_type`

### Changes in `src/types/index.ts`

- SIMPLIFY `UserPurchase` interface:
  - Remove: `target_type`, `chapter_id`
  - Change: `book_id` from `string | null` → `string`
  - Change: `books` from `{ title; slug } | null` → `{ id; title; slug; cover_image_url; author_profiles } `

### Files

- Sửa: `src/types/database.types.ts`
- Sửa: `src/types/index.ts`

---

## 3. Server Actions Refactor

### 3a. `purchases.actions.ts` — MAJOR REFACTOR

**Delete entirely:**
- `CheckoutTargetType` type
- `CheckoutSummary` type
- `getCheckoutSummary()` function
- `completeCheckout()` function

**New functions:**

| Function | Signature | Logic |
|----------|-----------|-------|
| `purchaseBook` | `(bookId: string) → ActionResult<{ redirectTo: string }>` | Auth → verify PREMIUM → check no existing → INSERT → revalidate → return redirect |
| `hasUserPurchasedBook` | `(bookId: string) → Promise<boolean>` | SELECT count from purchases WHERE user_id + book_id |
| `getUserPurchases` | `() → ActionResult<UserPurchase[]>` | SELECT with books(id, title, slug, cover_image_url, author_profiles(pen_name)) |

**`purchaseBook()` detail:**
1. `ensureAuthenticated()` — get user_id
2. Fetch book: verify `is_premium = true`, `is_published = true`
3. Check existing: `SELECT id FROM purchases WHERE user_id = ? AND book_id = ?`
4. If exists → return `{ success: true, message: "Bạn đã mua sách này rồi", data: { redirectTo } }`
5. INSERT `{ user_id, book_id, amount_cents: book.book_price_cents, status: 'COMPLETED', currency: 'VND' }`
6. If DB error (UNIQUE violation) → return friendly "Đã mua" message
7. `revalidatePath('/library')`, `revalidatePath('/books/${slug}')`
8. Return `{ success: true, data: { redirectTo: '/books/${slug}' } }`

### 3b. `premium-access.ts` — SIMPLIFY

**Remove:**
- `chapter_id` from purchase check OR clause
- Only check: `book_id.eq.${chapter.book_id}`

**Simplified logic flow:**
1. Chapter `is_free_preview = true` → allowed
2. Book `is_premium = false` AND chapter `is_premium = false` → allowed
3. No userId → not allowed ("Vui lòng đăng nhập")
4. Query: `purchases WHERE user_id = ? AND book_id = ? AND status = COMPLETED`
5. Found → allowed. Not found → not allowed.

### Files

- Sửa: `src/server/actions/purchases.actions.ts` (major rewrite)
- Sửa: `src/lib/premium-access.ts` (simplify)

---

## 4. UI Components & Routes

### 4a. DELETE — Bỏ trang /checkout

| File | Action |
|------|--------|
| `src/app/(main)/checkout/page.tsx` | DELETE |
| `src/app/(main)/checkout/submit-button.tsx` | DELETE |
| `src/app/(main)/checkout/loading.tsx` | DELETE |
| `src/app/(main)/checkout/error.tsx` | DELETE |
| `src/components/checkout/CheckoutSummaryCard.tsx` | DELETE |
| `src/components/premium/PurchaseCTAGroup.tsx` | DELETE |

### 4b. REFACTOR `PremiumPaywall.tsx`

**New props:**

```ts
type PremiumPaywallProps = {
  bookId: string;
  bookTitle: string;
  bookCoverUrl?: string | null;
  bookDescription?: string | null;
  priceCents: number;
  freePreviewCount?: number;
  isLoggedIn: boolean;
  currentPath: string;  // for login redirect callbackUrl
};
```

**Layout:**
- Book cover image (if available)
- Book title + short description
- Price display (formatted)
- Free preview note (if freePreviewCount > 0)
- Guest: "Đăng nhập để mua" button → `/auth/login?callbackUrl={currentPath}`
- Reader: `<PurchaseButton>` component

### 4c. NEW `PurchaseButton.tsx` (client component)

```tsx
// src/components/premium/PurchaseButton.tsx
"use client";
// Props: bookId, priceCents, bookSlug
// useTransition + purchaseBook() server action
// States: idle → pending → success/error
// Idle: "Mua ngay {price}" button
// Pending: "Đang xử lý..." disabled
// Success: router.push(redirectTo) + router.refresh()
// Error: show error message + retry
// Already owned (from action result): show "Đã mua" + link
```

### 4d. ENHANCE `/library/page.tsx`

Changes:
- Display `cover_image_url` for each purchased book
- Display `author_profiles.pen_name`
- Pagination: 12 items/page with `page` query param
- Enhanced empty state: "Bạn chưa mua sách nào" + "Khám phá sách" button
- "Tiếp tục đọc" button linking to last reading progress chapter

### 4e. REFACTOR `AccessGateBanner.tsx`

Pass additional props to PremiumPaywall: book info, price, free preview count.

### Files

- Xóa: 6 files (checkout route + components)
- Tạo: `src/components/premium/PurchaseButton.tsx`
- Sửa: `src/components/premium/PremiumPaywall.tsx`
- Sửa: `src/components/premium/AccessGateBanner.tsx`
- Sửa: `src/app/(main)/library/page.tsx`

---

## 5. Integration — Reader Page & Book Detail

### 5a. Reader page `/read/[bookSlug]/[chapterSlug]/page.tsx`

No logic change needed. Already calls `checkChapterAccess()` + shows `AccessGateBanner`.

**Data flow update:** Chapter fetch returns `chapter.books` with book info → pass to `AccessGateBanner` → `PremiumPaywall` displays book details + price on paywall.

### 5b. Book detail `/books/[slug]/page.tsx`

- Call `hasUserPurchasedBook(bookId)` for logged-in users
- If PREMIUM + not purchased: show purchase banner with `PurchaseButton`
- If already purchased: show "Bạn đã mua sách này" badge (✅)
- Free preview chapters remain clickable for all users

### 5c. Guest redirect flow

1. Guest hits chapter premium → paywall shows "Đăng nhập để mua"
2. Click → `/auth/login?callbackUrl=/read/{bookSlug}/{chapterSlug}`
3. After login → redirect back to chapter page
4. Now shows paywall with "Mua ngay" button (Reader mode)
5. Click → `purchaseBook()` → redirect to chapter with content

### 5d. Revalidation strategy

- After purchase: `revalidatePath('/library')`, `revalidatePath('/books/{slug}')`
- Reader page: server component, always fresh on navigation

### Files

- Sửa: `src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx` (pass extra props to AccessGateBanner)
- Sửa: `src/app/(main)/books/[slug]/page.tsx` (add purchase check + UI)

---

## 6. Edge Cases & Business Logic

| Edge Case | Handler | Logic |
|-----------|---------|-------|
| Reader mua sách 2 lần | `purchaseBook()` + UNIQUE constraint | App checks first, DB catches race condition |
| Author đổi PREMIUM → FREE sau purchase | No action needed | All chapters become free, old purchases harmless |
| Author đổi giá sau purchase | `purchaseBook()` reads current `book_price_cents` | Old purchases keep original amount_cents |
| Sách hủy xuất bản sau mua | Purchase still valid | Reader can still access via direct URL |
| DB error khi INSERT | `purchaseBook()` catches error | Return "Có lỗi xảy ra. Vui lòng thử lại." |
| Concurrent purchase (2 tabs) | UNIQUE constraint | Second INSERT fails, return "Đã mua" |

---

## Checklist — Spec Coverage

| Requirement | Design Section | Status |
|-------------|---------------|--------|
| FR-301: Paywall với book info + giá + nút Mua | §4b PremiumPaywall | ✅ |
| FR-302: Mock 1-click purchase | §3a purchaseBook() + §4c PurchaseButton | ✅ |
| FR-303: Unlock all chapters after purchase | §3b premium-access (check book_id) | ✅ |
| FR-304: Library page with covers + author + progress | §4d Library enhance | ✅ |
| FR-305: Guest "Đăng nhập để mua" + redirect | §4b PremiumPaywall + §5c Guest flow | ✅ |
| FR-306: UNIQUE constraint ngăn mua trùng | §1 Migration + §3a purchaseBook() | ✅ |
| NFR-301: Purchase ≤1s | §3a (single INSERT, no external API) | ✅ |
| NFR-302: Access check ≤200ms | §3b (single SELECT with index) | ✅ |
| NFR-303: UNIQUE(user_id, book_id) | §1 Migration | ✅ |
| NFR-304: Atomic purchase | §3a (single INSERT, DB transaction) | ✅ |
| NFR-305: Library load ≤2s | §4d (indexed query + pagination) | ✅ |
| SC-301 → SC-306 | Covered across §1-§6 | ✅ |
| Edge Cases (6) | §6 | ✅ |
