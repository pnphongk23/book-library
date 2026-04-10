# Implementation Design: Feature 1 — Quản lý Nội dung Sách

**Spec source**: `docs/specs/feature-1-quan-ly-noi-dung-sach.md`  
**Created**: 2026-04-09  
**Status**: Approved  
**Covers**: FR-101 → FR-110, NFR-101 → NFR-104, SC-101 → SC-105, 7 Edge Cases

---

## Overview

Codebase hiện tại đã có skeleton cho admin CRUD books/chapters/categories/users, nhưng logic permission, premium mode, upload, và author pages đều chưa đúng spec. Design này mô tả 7 nhóm thay đổi cần thực hiện.

---

## 1. Permission & Authorization Refactor

### Vấn đề

Tất cả server actions (`books.actions.ts`, `chapters.actions.ts`) đều dùng `ensureAdmin()` — chỉ Admin mới thao tác được. Spec yêu cầu **Author tự tạo/sửa/xóa sách + chapter của mình**.

### Giải pháp

Thay `ensureAdmin()` bằng 3 helper functions mới trong file `src/lib/auth-helpers.ts`:

| Helper | Logic | Trả về |
|---|---|---|
| `ensureAuthenticated()` | Check user đăng nhập + lấy profile | `{ user, profile }` hoặc error |
| `ensureAuthor()` | `ensureAuthenticated()` + profile.role phải là AUTHOR hoặc ADMIN | `{ user, profile, authorProfile }` |
| `ensureBookOwner(bookId)` | `ensureAuthor()` + kiểm tra `books.author_id` match `author_profiles.id` (Author) hoặc role === ADMIN (bypass) | `{ user, profile, authorProfile, book }` |

### Áp dụng vào actions

| Action | Helper mới |
|---|---|
| `createBook` | `ensureAuthor()` → auto gán `author_id` từ `authorProfile.id` |
| `updateBook(bookId)` | `ensureBookOwner(bookId)` |
| `deleteBook(bookId)` | `ensureBookOwner(bookId)` + soft delete check |
| `createChapter(bookId)` | `ensureBookOwner(bookId)` |
| `updateChapter(chapterId)` | Lookup `chapter.book_id` → `ensureBookOwner(bookId)` |
| `deleteChapter(chapterId)` | Lookup `chapter.book_id` → `ensureBookOwner(bookId)` + auto unpublish |
| `togglePublishBook(bookId)` | `ensureBookOwner(bookId)` + validate ≥1 chapter |

### Middleware

- `/admin/*` — giữ nguyên: check ADMIN
- `/author/*` — thêm mới trong `middleware.ts`: check role AUTHOR hoặc ADMIN, redirect `/auth/login` nếu chưa login, redirect `/author/register` nếu role READER

### Files thay đổi

- Tạo: `src/lib/auth-helpers.ts`
- Sửa: `src/server/actions/books.actions.ts`
- Sửa: `src/server/actions/chapters.actions.ts`
- Sửa: `src/middleware.ts`

---

## 2. Premium Mode & Schema Changes

### 2a. Thu hẹp `premium_mode`: 3 → 2 giá trị

**Spec**: `FREE | PREMIUM` (bỏ `CHAPTER_PREMIUM`)

**Thay đổi:**

| File | Thay đổi |
|---|---|
| `src/types/database.types.ts` | `PremiumMode = "FREE" \| "PREMIUM"` |
| `src/server/actions/books.actions.ts` | Zod schema: `.enum(["FREE", "PREMIUM"])` |
| `src/components/admin/BookForm.tsx` | Dropdown 2 options |
| DB migration (SQL) | Update existing `BOOK_PREMIUM` → `PREMIUM`, remove `CHAPTER_PREMIUM` |

### 2b. Derive `is_premium` từ `premium_mode`

- `premium_mode = "PREMIUM"` → `is_premium = true`, `book_price_cents` bắt buộc > 0
- `premium_mode = "FREE"` → `is_premium = false`, `book_price_cents = 0`
- Logic này nằm trong action, không cần client gửi `is_premium` riêng

### 2c. Chapter `is_premium` derivation

- Chapter trong sách PREMIUM → `is_premium = true` (trừ khi `is_free_preview = true`)
- Bỏ field `chapter_price_cents` khỏi Zod schema (không dùng nữa do bỏ `CHAPTER_PREMIUM`)
- Giữ column trong DB cho backward compatibility nhưng không expose trong forms

### 2d. `format_type`

Giữ nguyên `MARKDOWN | PDF | MIXED`. Author chọn thủ công trong form.

### Files thay đổi

- Sửa: `src/types/database.types.ts`
- Sửa: `src/server/actions/books.actions.ts`
- Sửa: `src/server/actions/chapters.actions.ts`
- Sửa: `src/components/admin/BookForm.tsx`
- Tạo: SQL migration file

---

## 3. Upload → Supabase Storage (FR-109, NFR-102)

### Hiện tại

`POST /api/upload` ghi file local `public/uploads/`, limit 10MB, Admin only.

### Thiết kế mới

**Approach:** Client-side upload trực tiếp → Supabase Storage. Lý do: có sẵn progress events, không bottleneck server Next.js.

### Buckets

| Bucket | Loại | Mục đích | Max size | Allowed MIME |
|---|---|---|---|---|
| `covers` | public | Ảnh bìa sách, avatar tác giả | 5MB | image/jpeg, image/png, image/webp |
| `chapters` | private | PDF chapters | 50MB | application/pdf |
| `avatars` | public | Avatar tác giả | 5MB | image/jpeg, image/png, image/webp |

### Path convention

```
covers/{userId}/{timestamp}-{hash}.{ext}
chapters/{userId}/{bookId}/{timestamp}-{hash}.pdf
avatars/{userId}/{timestamp}-{hash}.{ext}
```

### Component: `<FileUpload />`

```tsx
interface FileUploadProps {
  bucket: 'covers' | 'chapters' | 'avatars';
  maxSizeMB: number;
  accept: string;                    // e.g. "image/png,image/jpeg,image/webp"
  onUploadComplete: (url: string) => void;
  onError?: (error: string) => void;
  preview?: boolean;                 // Show image preview after upload
}
```

Tính năng:
- Progress bar (dùng `XMLHttpRequest` hoặc Supabase client upload callback)
- Retry button khi fail
- Client-side validation: file size + MIME type trước khi upload
- Image preview sau upload (cho covers/avatars)

### Refactor `/api/upload`

- Giữ làm fallback cho server-side upload nếu cần
- Sửa permission: AUTHOR hoặc ADMIN (không chỉ ADMIN)
- Phân biệt limit: image ≤5MB, PDF ≤50MB

### RLS trên Storage

- `covers`: public read, authenticated write (policy: `auth.uid()::text = path[1]`)
- `chapters`: authenticated read (need purchase check), authenticated write  
- `avatars`: public read, authenticated write

### Files thay đổi

- Tạo: `src/components/ui/FileUpload.tsx`
- Sửa: `src/app/api/upload/route.ts`
- Sửa: `src/lib/supabase/client.ts` (export storage helpers)
- Setup: Supabase Storage buckets + RLS policies

---

## 4. Slug Unique Auto-suffix (SC-105)

### Hiện tại

`slugify()` trong `lib/utils.ts` chỉ normalize text, không check DB trùng.

### Hàm mới: `generateUniqueSlug()`

```ts
async function generateUniqueSlug(
  supabase: SupabaseClient,
  table: 'books' | 'chapters',
  baseSlug: string,
  excludeId?: string
): Promise<string>
```

**Logic:**
1. `SELECT slug FROM {table} WHERE slug LIKE '{baseSlug}%'`
2. Nếu `baseSlug` chưa tồn tại → return `baseSlug`
3. Nếu tồn tại → parse suffix (`-2`, `-3`...) → tìm max → return `{baseSlug}-{max+1}`
4. `excludeId` dùng khi update (tránh tự conflict)

**Áp dụng trong:** `createBook`, `updateBook`, `createChapter`, `updateChapter`

### Files thay đổi

- Sửa: `src/lib/utils.ts` (thêm `generateUniqueSlug`)
- Sửa: `src/server/actions/books.actions.ts`
- Sửa: `src/server/actions/chapters.actions.ts`

---

## 5. Author Pages (UI Routes)

### Routes mới

| Route | Component | Mô tả |
|---|---|---|
| `/author/books/new` | `AuthorBookNewPage` | Form tạo sách mới |
| `/author/books/[bookId]/edit` | `AuthorBookEditPage` | Form sửa sách + publish toggle |
| `/author/books/[bookId]/chapters` | `AuthorChaptersPage` | List chapters + quản lý |
| `/author/books/[bookId]/chapters/new` | `AuthorChapterNewPage` | Form tạo chapter |
| `/author/books/[bookId]/chapters/[chapterId]/edit` | `AuthorChapterEditPage` | Form sửa chapter |

### Sửa route hiện tại

| Route | Thay đổi |
|---|---|
| `/author/books` | Link "Tạo sách" trỏ `/author/books/new` thay vì `/admin/books/new` |
| `/author/books` | Hiện tất cả sách (cả draft) thay vì chỉ published |
| `/author/edit` | Thêm field social_links |

### Components mới

| Component | File | Mô tả |
|---|---|---|
| `AuthorBookForm` | `src/components/author/AuthorBookForm.tsx` | Form tạo/sửa sách: 2 premium modes, category multi-select, cover upload, auto author_id |
| `AuthorChapterForm` | `src/components/author/AuthorChapterForm.tsx` | Form tạo/sửa chapter: markdown editor, PDF upload, free preview toggle, auto chapter_order |
| `PublishToggle` | `src/components/author/PublishToggle.tsx` | Button xuất bản/hủy xuất bản + validation feedback |
| `CategoryMultiSelect` | `src/components/ui/CategoryMultiSelect.tsx` | Multi-select dropdown cho categories (fetch từ `getAllCategories`) |

### Sửa components hiện tại

| Component | Thay đổi |
|---|---|
| `AuthorEditForm` | Thêm `social_links` fields (website, facebook, twitter — JSON object) |

### Author books listing: Hiện tất cả sách

Tạo action mới `getAuthorAllBooks()` (không filter `is_published = true` như `getAuthorOwnBooks`). Hiển thị badge Draft/Published trên mỗi card.

---

## 6. Admin Improvements

### 6a. Admin Users — đổi role đúng spec (FR-108)

**Hiện tại:** Toggle ADMIN ↔ READER  
**Spec:** READER ↔ AUTHOR (+ ADMIN nếu cần)

**Thay đổi:**
- Thay button "Đổi vai trò" bằng `<select>` dropdown: READER, AUTHOR, ADMIN
- `updateUserRole` action: khi đổi sang AUTHOR → check `author_profiles` tồn tại chưa → nếu chưa → tạo mới với `pen_name = user.name`
- Khi đổi từ AUTHOR → READER: giữ `author_profiles` (không xóa data)

### 6b. Admin Categories — xóa warning (US4-AC4)

**Hiện tại:** Xóa thẳng không cảnh báo  
**Spec:** Nếu danh mục có sách gán → hiện cảnh báo

**Thay đổi:**
- Tạo action `getCategoryBookCount(categoryId)` → return số sách
- UI: nếu count > 0 → hiện confirm dialog trước khi xóa
- Component: `CategoryDeleteButton` (client component với `confirm()` hoặc modal)

### 6c. Admin Books — soft delete (Edge case)

**Hiện tại:** `deleteBook` hard delete  
**Spec:** Sách có purchases → chỉ set `is_published = false`

**Thay đổi:**
- `deleteBook` action: check `purchases` count
  - Nếu 0 → hard delete (giữ nguyên)
  - Nếu > 0 → set `is_published = false` + return message "Sách đã có lượt mua, đã chuyển về trạng thái ẩn"

### Files thay đổi

- Sửa: `src/server/actions/users.actions.ts`
- Sửa: `src/app/(admin)/admin/users/page.tsx`
- Sửa: `src/server/actions/categories.actions.ts`
- Sửa: `src/app/(admin)/admin/categories/page.tsx`
- Sửa: `src/server/actions/books.actions.ts` (deleteBook)

---

## 7. Edge Cases & Business Logic

| Edge Case | Action | Logic |
|---|---|---|
| Sách 0 chapter → xuất bản | `togglePublishBook` | Count chapters. Nếu 0 → return error "Sách cần có ít nhất 1 chương trước khi xuất bản" |
| Upload ảnh sai format | `FileUpload` component | Client: `accept` prop filter. Server: MIME type validation |
| Upload PDF > 50MB | `FileUpload` component | Client: `file.size > maxSize` check. Supabase Storage: bucket policy limit |
| Slug trùng | `generateUniqueSlug()` | Auto-append suffix `-2`, `-3`... |
| Admin xóa sách có purchase | `deleteBook` | Check purchases count → soft delete (set `is_published = false`) |
| Author xóa chapter cuối sách published | `deleteChapter` | After delete → count remaining chapters → if 0 AND `is_published = true` → set `is_published = false` |
| Danh mục xóa khi có sách | `CategoryDeleteButton` | Show confirm dialog with book count → if confirmed → cascade delete `book_categories` → delete category |
| Author chưa có profile → vào edit | `/author/edit/page.tsx` | Đã có: redirect `/author/register`. Spec cũng cho phép auto-create. Giữ redirect hiện tại. |

---

## Checklist tổng hợp — Spec Coverage

| Requirement | Design Section | Status |
|---|---|---|
| FR-101: Author tạo sách | §1 Permission + §5 Author Pages | ✅ |
| FR-102: Author CRUD chapter | §1 Permission + §5 Author Pages | ✅ |
| FR-103: Free preview | §5 AuthorChapterForm | ✅ |
| FR-104: Premium mode FREE/PREMIUM | §2 Schema | ✅ |
| FR-105: Xuất bản/hủy xuất bản | §5 PublishToggle + §7 Edge | ✅ |
| FR-106: Admin CRUD categories | §6 Admin Improvements | ✅ |
| FR-107: N-N book ↔ categories | §5 CategoryMultiSelect | ✅ |
| FR-108: Admin quản lý users | §6 Admin Improvements | ✅ |
| FR-109: Upload Supabase Storage | §3 Upload | ✅ |
| FR-110: Author hồ sơ (pen_name, bio, avatar, social_links) | §5 AuthorEditForm | ✅ |
| NFR-101: ≤2s response | Inherent (Supabase direct) | ✅ |
| NFR-102: Upload progress + retry | §3 FileUpload | ✅ |
| NFR-103: Slug URL-safe | §4 slugify + unique | ✅ |
| NFR-104: Admin panel ADMIN-only | §1 Middleware | ✅ |
| SC-101 → SC-105 | Covered across §1-§7 | ✅ |
| Edge Cases (7) | §7 | ✅ |
