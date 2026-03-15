# Research: MVC Refactor — Book Library

## Phase 0 Research Output

---

## 1. Next.js Server Actions cho Read Operations

- **Decision**: Dùng Next.js Server Actions (`"use server"`) cho **tất cả** data fetching
- **Rationale**: Pattern đã đồng nhất trong project (5 action files, write + read). Server Actions chạy server-side nên không thêm network roundtrip so với direct Supabase calls trong Server Components. Đơn giản hóa maintenance vì 1 pattern duy nhất.
- **Alternatives**:
  - API Routes (`/api/*`) → quá nặng cho internal reads, tạo thêm HTTP layer không cần thiết
  - Direct Supabase in page → chính là violation cần fix
  - tRPC / React Query → overengineering cho project size này

## 2. Supabase Type Strategy

- **Decision**: Giữ hand-written types, validate khớp schema
- **Rationale**: Types hiện tại (`database.types.ts`) đã khớp 1:1 với `001_initial_schema.sql` (10 entities, đủ enums). `npx supabase gen types` cần linked project — dependency external không guaranteed.
- **Alternatives**:
  - Auto-generate via CLI → cần `--project-id` hoặc `--linked`, có thể break offline dev
  - Override với generic `Database` type → boilerplate cao, benefit thấp khi schema stable

## 3. Pattern: ActionResult\<T\> Wrapper

- **Decision**: Giữ `ActionResult<T>` pattern cho tất cả read/write actions
- **Rationale**: Type-safe error handling, consistent across codebase. Pages check `result.success` → render data hoặc error.
- **Alternatives**:
  - Throw exceptions → Next.js App Router bắt nhưng không type-safe, khó handle gracefully
  - Return raw data → mất error context, inconsistent

## 4. `as any` Elimination Strategy

- **Decision**: Tạo explicit return types cho mỗi read action, pages nhận typed objects
- **Rationale**: Root cause của `as any` là Supabase `.select()` trả về nested joins không typed. Khi action có explicit return type, page không cần cast.
- **Alternatives**:
  - Supabase `Database` generic → phức tạp, vẫn cần cast cho nested joins
  - Type assertion (`as BookWithChapters`) → vẫn unsafe nếu query thay đổi

## 5. Author Module Routing

- **Decision**: Đặt trong `(main)/author/*` route group
- **Rationale**: Author features là public-facing (register, profile), không phải admin. Tách khỏi `(admin)` theo responsibility.
- **Alternatives**:
  - `(admin)/author/*` → sai semantics, author ≠ admin
  - `(author)/author/*` → thêm route group mới không cần thiết

## 6. Phân chia Phases

- **Decision**: 4 phases tuần tự — MVC refactor trước, features mới sau
- **Rationale**: MVC refactor (Phase 1) tạo nền tảng — mọi page mới ở Phase 2, 3 sẽ tuân thủ MVC từ đầu. Phase 4 (type safety) cleanup cuối.
- **Alternatives**:
  - Song song → risk conflict, khó review
  - Features trước → build trên nền tảng vi phạm MVC

---

## Pages Vi Phạm MVC (Evidence)

| # | File | Queries | `as any` Count |
|---|------|---------|---------------|
| 1 | `(main)/page.tsx` | 2 parallel (books + categories) | 0 |
| 2 | `(main)/books/page.tsx` | Filter/search/pagination query | 0 |
| 3 | `(main)/books/[slug]/page.tsx` | Join 3 tables (author, chapters, reviews) | 2 |
| 4 | `(main)/library/page.tsx` | 2 parallel (purchases + progress) + auth | 2 |
| 5 | `(main)/authors/[authorId]/page.tsx` | 2 sequential (author + books) | 1 |
| 6 | `(main)/read/[bookSlug]/[chapterSlug]/page.tsx` | 1 join + auth + access check | 1 |
| 7 | `(admin)/admin/page.tsx` | 6 parallel queries | 2 |
| 8 | `(admin)/admin/books/[bookId]/edit/page.tsx` | 1 simple query | 0 |
| 9 | `(admin)/admin/books/[bookId]/chapters/page.tsx` | 2 sequential (book + chapters) | 1 |
| 10 | `(admin)/admin/books/[bookId]/chapters/[chapterId]/edit/page.tsx` | 1 simple query | 0 |

**Total**: 10 pages, 9 `as any` casts cần loại bỏ

---

## Existing Server Actions (Reusable)

| Action | File | Reusable? | Gap |
|--------|------|-----------|-----|
| `getBooks(filters)` | `books.actions.ts` | ⚠️ Partial | Thiếu `reviews(rating)` join, dùng cho admin list |
| `getBookBySlug(slug)` | `books.actions.ts` | ⚠️ Partial | Thiếu `reviews` join |
| `getAllCategories()` | `categories.actions.ts` | ✅ Yes | — |
| `getChaptersByBookId(bookId)` | `chapters.actions.ts` | ✅ Yes | — |

## New Actions Needed

| Action | File | Purpose |
|--------|------|---------|
| `getFeaturedBooks()` | `books.actions.ts` | Homepage — top 8 published |
| `getPublishedBooks(filters)` | `books.actions.ts` | Books listing — published only + reviews |
| `getBookDetailBySlug(slug)` | `books.actions.ts` | Book detail — + chapters + reviews |
| `getBookById(bookId)` | `books.actions.ts` | Admin book edit |
| `getPopularCategories()` | `categories.actions.ts` | Homepage — top 8 |
| `getChapterForReading(bookSlug, chapterSlug)` | `chapters.actions.ts` | Reader page |
| `getBookWithChaptersList(bookId)` | `chapters.actions.ts` | Admin chapters list |
| `getChapterById(bookId, chapterId)` | `chapters.actions.ts` | Admin chapter edit |
| `getDashboardStats()` | `admin.actions.ts` [NEW] | Admin dashboard |
| `getUserPurchases()` | `purchases.actions.ts` [NEW] | Library page |
| `getUserReadingProgress()` | `reading-progress.actions.ts` [NEW] | Library page |
| `getAuthorProfile(authorId)` | `authors.actions.ts` [NEW] | Author detail |
| `getAuthorBooks(authorId)` | `authors.actions.ts` [NEW] | Author detail |
| `createAuthorProfile(input)` | `authors.actions.ts` [NEW] | Author register |
| `updateAuthorProfile(input)` | `authors.actions.ts` [NEW] | Author edit |
| `getAuthorOwnBooks()` | `authors.actions.ts` [NEW] | Author "my books" |
| `getAuthorDashboardStats()` | `authors.actions.ts` [NEW] | Author dashboard |
| `createReview(bookId, input)` | `reviews.actions.ts` [NEW] | Book reviews |
| `updateReview(reviewId, input)` | `reviews.actions.ts` [NEW] | Book reviews |
| `deleteReview(reviewId)` | `reviews.actions.ts` [NEW] | Book reviews |
| `getBookReviews(bookId)` | `reviews.actions.ts` [NEW] | Book reviews |
| `toggleSubscription(authorId)` | `subscriptions.actions.ts` [NEW] | Subscribe |
| `checkSubscription(authorId)` | `subscriptions.actions.ts` [NEW] | Subscribe |
| `getUserProfile()` | `users.actions.ts` | User profile |
| `updateUserProfile(input)` | `users.actions.ts` | User profile |
| `getReadingHistory()` | `reading-progress.actions.ts` [NEW] | History page |
