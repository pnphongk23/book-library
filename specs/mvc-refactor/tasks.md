# Tasks: MVC Refactor — Book Library

**Input**: Design documents from `/specs/mvc-refactor/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: FR group this task belongs to (R=Refactor, B=Author, C=Reader, D=Types)

---

## Phase 1: Foundation — Types & Shared Infrastructure

**Purpose**: Thêm composite types mới vào `types/index.ts` — prerequisite cho tất cả actions

- [x] T001 [P] Thêm composite types (FeaturedBook, BookListItem, BookDetail, ChapterListItem, ChapterContent) vào `src/types/index.ts`
- [x] T002 [P] Thêm composite types (ReviewItem, AuthorPublicProfile, AuthorDashboardStats) vào `src/types/index.ts`
- [x] T003 [P] Thêm composite types (UserPurchase, UserReadingProgress, AdminDashboardStats) vào `src/types/index.ts`

**Checkpoint**: Types ready — tất cả server actions có thể reference typed return values

---

## Phase 2: MVC Refactor — Server Actions (FR-R01→R10) 🎯 MVP

**Goal**: Tạo read actions mới + modify existing actions để pages có thể gọi thay vì query trực tiếp

**Independent Test**: `grep -r "createSupabaseServer" src/app/` → 0 results sau Phase 3

### New Action Files

- [x] T004 [P] [R] Tạo `src/server/actions/admin.actions.ts` với `getDashboardStats()` → `ActionResult<AdminDashboardStats>`
- [x] T005 [P] [R] Tạo `src/server/actions/purchases.actions.ts` với `getUserPurchases()` → `ActionResult<UserPurchase[]>`
- [x] T006 [P] [R] Tạo `src/server/actions/reading-progress.actions.ts` với `getUserReadingProgress()` → `ActionResult<UserReadingProgress[]>`

### Modify Existing Actions

- [x] T007 [P] [R] Thêm `getFeaturedBooks()` vào `src/server/actions/books.actions.ts` → `ActionResult<FeaturedBook[]>`
- [ ] T008 [P] [R] Thêm `getPublishedBooks(filters)` vào `src/server/actions/books.actions.ts` → `ActionResult<PaginationResult<BookListItem>>`
- [ ] T009 [P] [R] Thêm `getBookDetailBySlug(slug)` vào `src/server/actions/books.actions.ts` → `ActionResult<BookDetail>`
- [ ] T010 [P] [R] Thêm `getBookById(bookId)` vào `src/server/actions/books.actions.ts` → `ActionResult<Book>`
- [ ] T011 [P] [R] Thêm `getPopularCategories()` vào `src/server/actions/categories.actions.ts` → `ActionResult<Category[]>`
- [ ] T012 [P] [R] Thêm `getChapterForReading(bookSlug, chapterSlug)` vào `src/server/actions/chapters.actions.ts` → `ActionResult<ChapterContent>`
- [ ] T013 [P] [R] Thêm `getBookWithChaptersList(bookId)` vào `src/server/actions/chapters.actions.ts` → `ActionResult<{book: Book; chapters: ChapterListItem[]}>`
- [ ] T014 [P] [R] Thêm `getChapterById(bookId, chapterId)` vào `src/server/actions/chapters.actions.ts` → `ActionResult<Chapter>`

**Checkpoint**: Tất cả server actions tồn tại → Phase 3 refactor pages

---

## Phase 3: MVC Refactor — Page Migrations (FR-R01→R10) 🎯 MVP

**Goal**: Refactor 10 pages để dùng server actions thay vì Supabase trực tiếp

**Independent Test**: `npm run build` + `grep -r "createSupabaseServer" src/app/` trả về 0

### Main Pages (depends on T007-T012)

- [ ] T015 [R] Refactor `src/app/(main)/page.tsx` — dùng `getFeaturedBooks()` + `getPopularCategories()` (FR-R01)
- [ ] T016 [R] Refactor `src/app/(main)/books/page.tsx` — dùng `getPublishedBooks()` + `getAllCategories()` (FR-R02)
- [ ] T017 [R] Refactor `src/app/(main)/books/[slug]/page.tsx` — dùng `getBookDetailBySlug()`, loại bỏ 2x `as any` (FR-R03)
- [ ] T018 [R] Refactor `src/app/(main)/library/page.tsx` — dùng `getUserPurchases()` + `getUserReadingProgress()`, loại bỏ 2x `as any` (FR-R04)
- [ ] T019 [R] Refactor `src/app/(main)/authors/[authorId]/page.tsx` — dùng `getAuthorProfile()` + `getAuthorBooks()`, loại bỏ 1x `as any` (FR-R05)
- [ ] T020 [R] Refactor `src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx` — dùng `getChapterForReading()`, loại bỏ 1x `as any` (FR-R10)

### Admin Pages (depends on T004, T010, T013, T014)

- [x] T021 [R] Refactor `src/app/(admin)/admin/page.tsx` — dùng `getDashboardStats()`, loại bỏ 2x `as any` (FR-R06)
- [x] T022 [R] Refactor `src/app/(admin)/admin/books/[bookId]/edit/page.tsx` — dùng `getBookById()` (FR-R07)
- [ ] T023 [R] Refactor `src/app/(admin)/admin/books/[bookId]/chapters/page.tsx` — dùng `getBookWithChaptersList()`, loại bỏ 1x `as any` (FR-R08)
- [x] T024 [R] Refactor `src/app/(admin)/admin/books/[bookId]/chapters/[chapterId]/edit/page.tsx` — dùng `getChapterById()` (FR-R09)

**Checkpoint**: MVC refactor hoàn tất — 0 Supabase imports trong pages, 0 `as any` casts

---

## Phase 4: Author Module (FR-B01→B04)

**Goal**: Tạo Author management pages + actions

**Independent Test**: Navigate author register → edit → my-books → dashboard flow

### Server Actions

- [ ] T025 [P] [B] Tạo `src/server/actions/authors.actions.ts` với `createAuthorProfile()`, `updateAuthorProfile()`, `getAuthorOwnBooks()`, `getAuthorDashboardStats()`, `getAuthorProfile()`, `getAuthorBooks()`

### Pages & Components

- [x] T026 [P] [B] Tạo `src/components/author/AuthorRegisterForm.tsx` — form tạo pen_name, bio (FR-B01)
- [ ] T027 [P] [B] Tạo `src/components/author/AuthorEditForm.tsx` — form edit pen_name, bio, avatar (FR-B02)
- [x] T028 [B] Tạo `src/app/(main)/author/register/page.tsx` — author registration page (FR-B01, depends T025, T026)
- [ ] T029 [B] Tạo `src/app/(main)/author/edit/page.tsx` — author profile edit page (FR-B02, depends T025, T027)
- [ ] T030 [B] Tạo `src/app/(main)/author/books/page.tsx` — "My Books" listing (FR-B03, depends T025)
- [x] T031 [B] Tạo `src/app/(main)/author/dashboard/page.tsx` — author statistics (FR-B04, depends T025)

**Checkpoint**: Author module complete — 4 pages + CRUD actions

---

## Phase 5: Reader Features (FR-C01→C04)

**Goal**: Reviews, Subscribe, Profile, Reading History

**Independent Test**: Create review → view on book detail; toggle subscribe; view profile; check history

### Server Actions

- [ ] T032 [P] [C] Tạo `src/server/actions/reviews.actions.ts` với `createReview()`, `updateReview()`, `deleteReview()`, `getBookReviews()`
- [x] T033 [P] [C] Tạo `src/server/actions/subscriptions.actions.ts` với `toggleSubscription()`, `checkSubscription()`
- [x] T034 [P] [C] Thêm `getUserProfile()` + `updateUserProfile()` vào `src/server/actions/users.actions.ts`
- [x] T035 [P] [C] Thêm `getReadingHistory()` vào `src/server/actions/reading-progress.actions.ts`

### Pages & Components

- [ ] T036 [P] [C] Tạo `src/components/books/ReviewForm.tsx` + `ReviewList.tsx` (FR-C02)
- [x] T037 [P] [C] Tạo `src/components/author/SubscribeButton.tsx` (FR-C03)
- [x] T038 [C] Tạo `src/app/(main)/profile/page.tsx` — user profile page (FR-C01, depends T034)
- [x] T039 [C] Tạo `src/app/(main)/library/history/page.tsx` — reading history (FR-C04, depends T035)
- [x] T040 [C] Tích hợp ReviewForm + ReviewList vào `books/[slug]/page.tsx` (FR-C02, depends T032, T036)
- [x] T041 [C] Tích hợp SubscribeButton vào `authors/[authorId]/page.tsx` (FR-C03, depends T033, T037)

**Checkpoint**: Reader features complete — reviews, subscribe, profile, history

---

## Phase 6: Type Safety & Polish (FR-D01)

**Purpose**: Final type validation + cleanup

- [ ] T042 [D] Validate `src/types/database.types.ts` khớp DB schema — fix mismatches nếu có
- [x] T043 [D] Run `npm run build` → fix lỗi TypeScript nếu có
- [x] T044 [D] Run `grep -r "as any" src/app/` → confirm 0 results
- [ ] T045 [D] Run `grep -r "createSupabaseServer" src/app/` → confirm chỉ còn auth callback + api routes
- [ ] T046 Run `npx next lint` → fix eslint warnings

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Types)**: No dependencies — start immediately
- **Phase 2 (Actions)**: Depends on Phase 1 completion
- **Phase 3 (Pages)**: Depends on Phase 2 completion — BLOCKS on corresponding actions
- **Phase 4 (Author)**: Depends on Phase 1 — can run parallel with Phase 2-3
- **Phase 5 (Reader)**: Depends on Phase 1 — can run parallel with Phase 2-3
- **Phase 6 (Polish)**: Depends on ALL phases complete

### Within Each Phase

- Tasks marked [P] can run in parallel (different files)
- Actions before pages (pages depend on actions)
- Components before pages that use them

### Parallel Opportunities

- T001, T002, T003 — all parallel (different type groups)
- T004-T014 — all parallel (different action files)
- T025, T032, T033, T034, T035 — all parallel (different action files)
- T026, T027, T036, T037 — all parallel (different components)

---

## Implementation Strategy

### MVP First (Phase 1→3)

1. Phase 1: Types → Phase 2: Actions → Phase 3: Page migrations
2. **STOP and VALIDATE**: `npm run build` + grep checks
3. This delivers SC-1 through SC-4 (success criteria)

### Incremental Delivery

1. MVP (Phase 1-3) → MVC clean ✅
2. + Phase 4 → Author module ✅ (SC-5)
3. + Phase 5 → Reader features ✅ (SC-6)
4. + Phase 6 → Type safety ✅ (SC-7)

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label: R=Refactor, B=Author, C=Reader, D=Types
- `npm run build` is the primary validation gate
- Constitution §1.1: NO `any` type — all actions return typed results
- Constitution §1.2: Max 40 LOC/fn — split complex actions into helpers
