# Implementation Plan: MVC Refactor

**Branch**: `refactor/mvc-separation` | **Date**: 2026-03-15 | **Spec**: [spec.md](file:///Users/phamnhuphong/Git/book-library/specs/mvc-refactor/spec.md)
**Input**: Feature specification from `/specs/mvc-refactor/spec.md`

## Summary

Refactor 10 pages để loại bỏ Supabase queries trực tiếp (View chứa logic Controller), di chuyển toàn bộ data access vào `server/actions/` (Controller layer). Bổ sung Author module (4 pages), Reader features (Reviews, Subscribe, Profile, Reading history), và loại bỏ mọi `as any` cast.

## Technical Context

**Language/Version**: TypeScript 5 · Next.js 16.1.6 · React 19.2.3
**Primary Dependencies**: `@supabase/ssr` ^0.9.0 · `@supabase/supabase-js` ^2.99.1 · `zod` ^4.3.6 · `lucide-react` · `react-markdown`
**Storage**: Supabase (PostgreSQL) — 10 tables đã có schema
**Testing**: Chưa có test framework (constitution yêu cầu Vitest — **NEEDS CLARIFICATION** có setup cho project này không)
**Target Platform**: Web application (SSR/SSG via Next.js App Router)
**Project Type**: Web application (full-stack monolith)
**Performance Goals**: Server actions chạy server-side → không thêm latency so với direct queries
**Constraints**: Không thay đổi DB schema, RLS policies giữ nguyên, không tích hợp payment
**Scale/Scope**: ~25 files cần modify/tạo mới, 10 pages refactor, 8 pages mới

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| §1.1 No `any` type | ⚠️ **VIOLATION** | 10+ `as any` cast trong pages hiện tại → sẽ FIX trong refactor |
| §1.1 Strict mode | ✅ PASS | `tsconfig.json` có `"strict": true` |
| §1.2 Single Responsibility | ⚠️ **VIOLATION** | Pages chứa data fetch logic → sẽ FIX (tách vào server actions) |
| §1.2 Max 40 LOC/fn, 300 LOC/file | ✅ PASS | Các pages đều < 120 LOC |
| §1.3 Components → No business logic | ⚠️ **VIOLATION** | `page.tsx` = component đang chứa queries → sẽ FIX |
| §1.4 Path alias `@/` | ✅ PASS | Đã dùng `@/` consistently |
| §1.4 No circular deps | ✅ PASS | `server/actions/` → `lib/` → OK |
| §4.3 No waterfall requests | ✅ PASS | Đã dùng `Promise.all()` ở pages phức tạp |
| §5 Input validation | ✅ PASS | Write actions dùng Zod schema |

**Gate Result**: 3 violations sẽ được FIX bởi chính refactor này → **PASS (conditional)**

## Project Structure

### Documentation (this feature)

```text
specs/mvc-refactor/
├── spec.md              # Feature specification (input)
├── plan.md              # This file (/arch plan output)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
└── checklists/          # Verification checklists
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── (admin)/admin/         # Admin pages (refactor: remove Supabase imports)
│   ├── (auth)/auth/           # Auth pages (giữ nguyên)
│   ├── (main)/                # Public pages (refactor + new pages)
│   │   ├── author/            # [NEW] Author module (register, edit, books, dashboard)
│   │   ├── profile/           # [NEW] User profile
│   │   └── library/history/   # [NEW] Reading history
│   └── api/                   # API routes (giữ nguyên)
├── components/
│   ├── author/                # [NEW] AuthorRegisterForm, AuthorEditForm, SubscribeButton
│   └── books/                 # [NEW] ReviewForm, ReviewList
├── lib/                       # Utilities (giữ nguyên)
├── server/actions/
│   ├── admin.actions.ts       # [NEW] Dashboard stats
│   ├── authors.actions.ts     # [NEW] Author CRUD
│   ├── auth.actions.ts        # (giữ nguyên)
│   ├── books.actions.ts       # [MODIFY] Thêm read actions
│   ├── categories.actions.ts  # [MODIFY] Thêm getPopularCategories
│   ├── chapters.actions.ts    # [MODIFY] Thêm read actions
│   ├── purchases.actions.ts   # [NEW] User purchases
│   ├── reading-progress.actions.ts  # [NEW] Reading progress
│   ├── reviews.actions.ts     # [NEW] Reviews CRUD
│   ├── subscriptions.actions.ts     # [NEW] Subscribe toggle
│   └── users.actions.ts       # [MODIFY] Thêm profile actions
└── types/
    ├── database.types.ts      # [MODIFY] Validate/regenerate
    └── index.ts               # [MODIFY] Thêm new types
```

**Structure Decision**: Giữ nguyên flat `server/actions/` pattern (đã established). Mỗi domain entity = 1 action file. Các page mới nằm trong route group `(main)` tuân theo Next.js App Router convention.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|--------------------------------------|
| `as any` casts hiện tại | Supabase query returns untyped nested joins | Sẽ loại bỏ bằng typed server actions với explicit return types |
| Pages import Supabase directly | Ban đầu code nhanh, chưa tách layers | Refactor chính là mục tiêu của spec này |
