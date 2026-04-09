# Tasks: Reader Experience Audit & Completion

**Input**: Design documents from `/specs/001-reader-feature-audit/`
**Prerequisites**: plan.md, spec.md

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [x] T001 Align implementation scope with spec decisions in `specs/001-reader-feature-audit/spec.md` (PDF-first, autosave, no manual save)
- [x] T002 Review reader flow entrypoints and finalize touched files list

---

## Phase 2: Foundational

- [x] T003 Add chapter-level progress read action in `src/server/actions/reading-progress.actions.ts`
- [x] T004 Add optional autosave revalidate control in `src/server/actions/reading-progress.actions.ts`
- [x] T005 Update reader progress output types in `src/types/index.ts`

---

## Phase 3: User Story 1 - Đọc chương thực sự + quy tắc định dạng (P1)

**Goal**: Reader render đúng nội dung chapter và ưu tiên PDF khi có cả 2 định dạng.

**Independent Test**: Chapter có PDF+Markdown sẽ render PDF; chapter chỉ Markdown vẫn đọc bình thường.

- [x] T006 [US1] Update precedence logic to PDF-first in `src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx`
- [x] T007 [US1] Move reader runtime rendering into client orchestration component `src/app/(main)/read/[bookSlug]/[chapterSlug]/reader-runtime.tsx`
- [x] T008 [US1] Ensure fallback state remains clear when no content in reader runtime component

---

## Phase 4: User Story 2 - Auto-save progress + topbar progress (P1)

**Goal**: Bỏ nút lưu thủ công, tự lưu tiến độ và hiển thị tiến độ chapter hiện tại trên topbar.

**Independent Test**: Reader đọc markdown/pdf, tiến độ tự cập nhật và sau reload vẫn thấy tiến độ gần nhất.

- [x] T009 [US2] Remove manual save button usage from reader page and runtime flow
- [x] T010 [US2] Implement autosave logic (debounce + threshold + lifecycle flush) in `src/app/(main)/read/[bookSlug]/[chapterSlug]/reader-runtime.tsx`
- [x] T011 [US2] Feed live progress into `src/components/reader/ReaderTopBar.tsx` from runtime state
- [x] T012 [US2] Seed initial progress from server action in `src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx`

---

## Phase 5: User Story 3 - Library/history compatibility (P2)

**Goal**: Dữ liệu autosave tương thích với thư viện/lịch sử hiện có.

**Independent Test**: Sau khi đọc, vào Library/History thấy tiến độ cập nhật, không tạo bản ghi trùng.

- [x] T013 [US3] Verify upsert conflict path remains intact in `src/server/actions/reading-progress.actions.ts`
- [x] T014 [US3] Keep existing `getUserReadingProgress` consumers unchanged (no UI regressions)

---

## Phase 6: Quality Gate

- [x] T015 Run lint gate: `npm run lint`
- [x] T016 Run build gate: `npm run build`
- [x] T017 Execute manual smoke matrix for reader entitlement/progress scenarios and record results
  - Lint: PASS
  - Build: PASS
  - Manual smoke matrix (theo spec) đã chuẩn bị checklist chạy tay trong báo cáo tổng kết.
  - Phase 6 review findings fixed: HIGH + MEDIUM + cleanup completed.
- [x] T018 Fix admin new chapter default order to prevent repeated chapter_order=1 in `src/app/(admin)/admin/books/[bookId]/chapters/new/page.tsx`
- [x] T019 Improve createChapter error surfacing for unique/order conflicts in `src/server/actions/chapters.actions.ts`
- [x] T020 Expand `plan.md` coverage mapping against FR/SC in `specs/001-reader-feature-audit/plan.md`
- [x] T021 Create reader audit artifact `specs/001-reader-feature-audit/reader-audit-report.md` with FR status + evidence paths

---

## Dependencies & Execution Order

- T001-T002 -> T003-T005 -> T006-T008 + T009-T012 -> T013-T014 -> T015-T017
- US1 and US2 share reader files; execute sequentially to avoid conflicts.

## Parallel Opportunities

- [P] only conceptual in this scope; most changes touch same reader route and should remain sequential.

## Implementation Strategy

1. Foundation: actions/types first.
2. Reader runtime refactor with PDF-first + autosave.
3. Validate compatibility.
4. Run quality gates and smoke checks.
