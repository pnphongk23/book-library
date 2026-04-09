# Implementation Plan: Feature 1 — Quan ly Noi dung Sach

**Design source**: `docs/superpowers/specs/2026-04-09-feature-1-quan-ly-design.md`  
**Spec source**: `docs/specs/feature-1-quan-ly-noi-dung-sach.md`  
**Created**: 2026-04-09  
**Status**: Ready for implementation  
**Total tasks**: 15  
**Estimated sections**: 7 (maps 1:1 with design spec sections)

---

## Task Dependency Graph

```
Task 1  (DB Migration)
  |
Task 2  (Types)
  |
Task 3  (Auth Helpers)          Task 4  (Slug Utility)
  |                                |
  +-------+-------+-------+-------+
  |       |       |       |
Task 5  Task 6  Task 7  Task 8
(Books)  (Chaps) (Cats)  (Users)
  |       |       |       |
  +---+---+       |       |
      |           |       |
  Task 9 (Upload) |       |
      |           |       |
  +---+-----------+-------+
  |
Task 10 (Author Book Form)
Task 11 (Author Chapter Form)
Task 12 (Author Pages & Routes)   [parallelizable with Task 13]
Task 13 (Admin Pages)              [parallelizable with Task 12]
  |
Task 14 (Middleware)
  |
Task 15 (E2E Verification)
```

---

## Task 1: Database Migration — Premium Mode & Storage Buckets

### What

Create SQL migration `003_feature1_premium_mode_and_storage.sql` to:
1. Alter the `premium_mode` enum: rename `BOOK_PREMIUM` to `PREMIUM`, remove `CHAPTER_PREMIUM`
2. Update existing rows: `UPDATE books SET premium_mode = 'PREMIUM' WHERE premium_mode = 'BOOK_PREMIUM'`
3. Add RLS policies for Admin to bypass book/chapter read restrictions (needed for admin CRUD)
4. Add RLS policy for author_profiles: Author can manage own profile
5. Create Supabase Storage buckets via SQL: `covers` (public, 5MB), `chapters` (private, 50MB), `avatars` (public, 5MB)
6. Add Storage RLS policies for each bucket

### Files

- **Create**: `supabase/migrations/003_feature1_premium_mode_and_storage.sql`

### SQL Content

```sql
-- 1. Alter premium_mode enum: rename BOOK_PREMIUM → PREMIUM, remove CHAPTER_PREMIUM
-- PostgreSQL doesn't support ALTER TYPE RENAME VALUE, so we need a migration approach:
ALTER TYPE premium_mode RENAME TO premium_mode_old;
CREATE TYPE premium_mode AS ENUM ('FREE', 'PREMIUM');

-- Update books table to use new enum
ALTER TABLE books ALTER COLUMN premium_mode TYPE VARCHAR(30);
UPDATE books SET premium_mode = 'PREMIUM' WHERE premium_mode IN ('BOOK_PREMIUM', 'CHAPTER_PREMIUM');
UPDATE books SET premium_mode = 'FREE' WHERE premium_mode NOT IN ('FREE', 'PREMIUM');
ALTER TABLE books ALTER COLUMN premium_mode TYPE premium_mode USING premium_mode::premium_mode;
ALTER TABLE books ALTER COLUMN premium_mode SET DEFAULT 'FREE';
DROP TYPE premium_mode_old;

-- 2. Admin bypass RLS for books (read all, including draft)
CREATE POLICY "Admin can manage all books" ON books FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
);

-- 3. Admin bypass RLS for chapters
CREATE POLICY "Admin can manage all chapters" ON chapters FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
);

-- 4. Authors can manage own chapters (via book ownership)
CREATE POLICY "Authors can manage own chapters" ON chapters FOR ALL USING (
  book_id IN (
    SELECT id FROM books WHERE author_id IN (
      SELECT id FROM author_profiles WHERE user_id = auth.uid()
    )
  )
);

-- 5. Admin can manage categories (INSERT, UPDATE, DELETE)
CREATE POLICY "Admin can manage categories" ON categories FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
);

-- 6. Author profiles: users manage own
ALTER TABLE author_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Author can view own profile" ON author_profiles FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Author can update own profile" ON author_profiles FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Author can insert own profile" ON author_profiles FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Public can view author profiles" ON author_profiles FOR SELECT USING (true);
CREATE POLICY "Admin manages all author profiles" ON author_profiles FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
);

-- 7. Admin can manage all profiles (for user management)
CREATE POLICY "Admin can view all profiles" ON profiles FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
);
CREATE POLICY "Admin can update all profiles" ON profiles FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
);

-- 8. Storage buckets (run via Supabase dashboard or supabase CLI)
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES
--   ('covers', 'covers', true, 5242880, ARRAY['image/jpeg','image/png','image/webp']),
--   ('chapters', 'chapters', false, 52428800, ARRAY['application/pdf']),
--   ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg','image/png','image/webp']);
```

### Depends on

- None (foundation task)

### Verification

1. Run `npx supabase db push` or apply migration locally
2. Verify: `SELECT enum_range(NULL::premium_mode)` returns `{FREE,PREMIUM}`
3. Verify: `SELECT * FROM pg_policies WHERE tablename = 'books'` includes Admin policy
4. Verify Storage buckets exist in Supabase dashboard

### Acceptance Criteria

- FR-104: `premium_mode` enum is `FREE | PREMIUM` (2 values only)
- NFR-104: Admin RLS policies added
- FR-109: Storage buckets configured

### Edge Cases

- Existing books with `BOOK_PREMIUM` or `CHAPTER_PREMIUM` must be migrated to `PREMIUM`
- Migration must be idempotent (check if old enum exists before renaming)

---

## Task 2: Update TypeScript Types

### What

Update `database.types.ts` and `index.ts` to reflect the new schema:
1. `PremiumMode` type: `"FREE" | "PREMIUM"` (remove `BOOK_PREMIUM` and `CHAPTER_PREMIUM`)
2. Remove `PurchaseTargetType` `CHAPTER` value if CHAPTER_PREMIUM is removed (keep for now — purchases table still exists)
3. Add `social_links` to `AuthorPublicProfile` in `index.ts`

### Files

- **Modify**: `src/types/database.types.ts`
- **Modify**: `src/types/index.ts`

### Specific Changes

**`src/types/database.types.ts`** (line 3):
```typescript
// OLD
export type PremiumMode = "FREE" | "BOOK_PREMIUM" | "CHAPTER_PREMIUM";
// NEW
export type PremiumMode = "FREE" | "PREMIUM";
```

Also update `Database.public.Enums.premium_mode` to match.

**`src/types/index.ts`** — add `social_links` to `AuthorPublicProfile`:
```typescript
export interface AuthorPublicProfile {
  id: string;
  pen_name: string;
  bio: string | null;
  avatar_url: string | null;
  social_links: Record<string, string> | null;  // NEW
  user_id: string;
  is_verified: boolean;
}
```

### Depends on

- Task 1 (DB migration must match types)

### Verification

1. `npx tsc --noEmit` — zero type errors related to `PremiumMode`
2. Grep for `BOOK_PREMIUM` and `CHAPTER_PREMIUM` — should only appear in migration file

### Acceptance Criteria

- FR-104: Type-safe enforcement of 2 premium modes
- FR-110: `social_links` typed on author profile

---

## Task 3: Auth Helpers — Permission & Authorization Refactor

### What

Create a shared auth helpers module with 3 reusable functions to replace the duplicated `ensureAdmin()` pattern across all action files. This is the foundation for enabling Author-level access.

### Files

- **Create**: `src/lib/auth-helpers.ts`

### Implementation Details

Create 3 exported async functions:

**`ensureAuthenticated()`**
- Call `createSupabaseServer()`, then `supabase.auth.getUser()`
- If no user → throw/return `{ success: false, error: "Vui long dang nhap" }`
- Fetch `profiles` row by `user.id`
- If `!profile.is_active` → return error "Tai khoan da bi khoa"
- Return `{ user, profile, supabase }`

**`ensureAuthor()`**
- Call `ensureAuthenticated()`
- Check `profile.role === 'AUTHOR' || profile.role === 'ADMIN'`
- If not → return error "Ban khong co quyen tac gia"
- Fetch `author_profiles` by `user_id`
- **ADMIN bypass**: If no `author_profiles` AND `profile.role === 'ADMIN'` → set `authorProfile = null` (ADMIN may not be an author)
- If no `author_profiles` AND `profile.role !== 'ADMIN'` → return error "Ban chua dang ky tac gia"
- Return `{ user, profile, authorProfile: AuthorProfile | null, supabase }`

**`ensureBookOwner(bookId: string)`**
- Call `ensureAuthor()`
- Fetch book by `bookId`
- If not found → return error "Khong tim thay sach"
- If `profile.role === 'ADMIN'` → bypass ownership check (no `authorProfile` needed)
- If `authorProfile === null` → return error "Ban chua dang ky tac gia" (non-admin without profile)
- If `book.author_id !== authorProfile.id` → return error "Ban khong co quyen voi sach nay"
- Return `{ user, profile, authorProfile, book, supabase }`

**`ensureAdmin()`**
- Call `ensureAuthenticated()`
- Check `profile.role === 'ADMIN'`
- If not → return error "Ban khong co quyen thuc hien thao tac nay"
- Return `{ user, profile, supabase }`

Each function returns a discriminated union:
```typescript
type AuthResult<T> = 
  | { success: true; data: T }
  | { success: false; error: string };
```

### Depends on

- Task 2 (needs updated types)

### Verification

1. `npx tsc --noEmit` — file compiles
2. Unit check: import each function in a test file and verify type signatures

### Acceptance Criteria

- FR-101, FR-102, FR-105: Author can act on own books (helper enables this)
- NFR-104: Admin-only enforcement via `ensureAdmin()`

### Edge Cases

- User is ADMIN but has no `author_profiles` → `ensureAuthor()` should still work (ADMIN bypass)
- User account is deactivated (`is_active = false`) → reject early in `ensureAuthenticated()`

---

## Task 4: Slug Unique Auto-suffix

### What

Add `generateUniqueSlug()` function to `src/lib/utils.ts` that checks the database for existing slugs and appends `-2`, `-3` suffixes when needed.

### Files

- **Modify**: `src/lib/utils.ts`

### Implementation Details

```typescript
import { SupabaseClient } from "@supabase/supabase-js";

export async function generateUniqueSlug(
  supabase: SupabaseClient,
  table: "books" | "chapters" | "categories",
  baseSlug: string,
  options?: {
    excludeId?: string;
    scopeColumn?: string;   // e.g. "book_id" for chapters
    scopeValue?: string;    // e.g. the actual bookId
  }
): Promise<string>
```

**Logic:**
1. `slugify(baseSlug)` to normalize
2. Query: `SELECT slug FROM {table} WHERE slug LIKE '{normalizedSlug}%'`
   - If `scopeColumn` provided, add `.eq(scopeColumn, scopeValue)`
   - If `excludeId` provided, add `.neq('id', excludeId)`
3. If `normalizedSlug` not in results → return it
4. Else parse all suffixes (e.g., `my-book-2` → 2), find max, return `{normalizedSlug}-{max+1}`

### Depends on

- Task 1 (DB must be accessible)

### Verification

1. `npx tsc --noEmit` compiles
2. Manual test: create book with slug "test-book", create another with same title → expect "test-book-2"

### Acceptance Criteria

- SC-105: Slug auto-generation handles Vietnamese diacritics, special chars, duplicates
- NFR-103: Slug is URL-safe, lowercase, no Vietnamese diacritics

### Edge Cases

- Title with only special characters → slug becomes empty → use fallback "untitled"
- Slug like "my-book-20" exists, new slug "my-book-2" doesn't → return "my-book-2" (not "my-book-21")
- Chapter slugs are scoped per book (unique within `book_id`), not globally

---

## Task 5: Refactor `books.actions.ts` — Permission + Premium + Slug

### What

Major refactor of the books server actions to:
1. Replace all `ensureAdmin()` calls with appropriate auth helpers
2. Update Zod schema: `premiumMode` enum to `["FREE", "PREMIUM"]`
3. Derive `is_premium` and `book_price_cents` from `premium_mode` in actions (not from client)
4. Use `generateUniqueSlug()` for slug generation
5. Implement soft-delete logic for books with purchases
6. Add `togglePublishBook()` action with chapter count validation
7. Add `getAuthorAllBooks()` action (includes draft books)
8. Auto-set `published_at` timestamp on publish
9. Add `revalidatePath("/author/books")` to all mutating actions

### Files

- **Modify**: `src/server/actions/books.actions.ts`

### Specific Changes

**Zod schema update:**
```typescript
const createBookSchema = z.object({
  authorId: z.string().uuid().optional(), // ADMIN can specify; AUTHOR auto-set (ignored if provided)
  title: z.string().min(2, "Tieu de phai co it nhat 2 ky tu"),
  description: z.string().optional(),
  coverImageUrl: z.string().url().optional().or(z.literal("")),
  formatType: z.enum(["PDF", "MARKDOWN", "MIXED"]),
  premiumMode: z.enum(["FREE", "PREMIUM"]).default("FREE"),  // CHANGED: 2 values
  bookPriceCents: z.number().int().min(0).optional(),
  pdfFileUrl: z.string().url().optional().or(z.literal("")),
  categoryIds: z.array(z.string().uuid()).optional(),
});
```

**`createBook` changes:**
- Replace `ensureAdmin()` with `ensureAuthor()`
- **AUTHOR**: Auto-set `author_id` from `authorProfile.id` (ignore any `authorId` from input)
- **ADMIN**: If `input.authorId` provided → use it (verify author exists). If not provided and ADMIN has `authorProfile` → use own. If not provided and no `authorProfile` → return error "Admin phai chon tac gia"
- Use `generateUniqueSlug(supabase, 'books', slugify(title))`
- Derive `is_premium = premiumMode === "PREMIUM"`
- If `premiumMode === "FREE"` → force `book_price_cents = 0`
- If `premiumMode === "PREMIUM"` → validate `bookPriceCents > 0`
- Set `is_published = false` always (draft on create)

**`updateBook` changes:**
- Replace `ensureAdmin()` with `ensureBookOwner(bookId)` (ADMIN bypasses ownership)
- Use `generateUniqueSlug(..., { excludeId: bookId })` when title changes
- Derive `is_premium` from `premiumMode`
- Remove `authorId` from updatable fields (immutable after create)

**`deleteBook` changes:**
- Replace `ensureAdmin()` with `ensureBookOwner(bookId)` (ADMIN bypasses ownership)
- Before delete: `SELECT count(*) FROM purchases WHERE book_id = bookId AND status = 'COMPLETED'`
- If count > 0 → `UPDATE books SET is_published = false` + return message "Sach da co luot mua, da chuyen ve trang thai an"
- If count === 0 → hard delete (current behavior)

**New action `togglePublishBook(bookId: string)`:**
- `ensureBookOwner(bookId)`
- Fetch current `is_published` state
- If publishing (`is_published: false → true`):
  - Count chapters: `SELECT count(*) FROM chapters WHERE book_id = bookId`
  - If 0 → return error "Sach can co it nhat 1 chuong truoc khi xuat ban"
  - Set `is_published = true`, `published_at = now()`
- If unpublishing:
  - Set `is_published = false`
  - (Reader access preserved — no action needed on purchases)
- Revalidate paths

**New action `getAuthorAllBooks()`:**
- **NOTE**: This action is defined in `authors.actions.ts` (Task 12), not here — listed for reference only
- Call `ensureAuthor()`
- Query `books` where `author_id = authorProfile.id` (no `is_published` filter)
- Include `book_categories`, `author_profiles`, chapter count
- Return with draft/published badge data

### Depends on

- Task 3 (auth helpers)
- Task 4 (slug utility)

### Verification

1. `npx tsc --noEmit` compiles
2. Test: Author creates book → verify `author_id` auto-set
3. Test: Author tries to update another author's book → verify rejection
4. Test: Create book with duplicate title → verify slug suffix
5. Test: Delete book with purchases → verify soft delete
6. Test: Publish book with 0 chapters → verify error message

### Acceptance Criteria

- FR-101: Author creates book with metadata
- FR-104: Premium mode FREE/PREMIUM only
- FR-105: Publish/unpublish with validation
- FR-107: Category assignment via `categoryIds`
- NFR-101: Direct Supabase calls (< 2s)
- Edge Case: Sach 0 chapter khong cho xuat ban
- Edge Case: Admin xoa sach co purchase → soft delete

---

## Task 6: Refactor `chapters.actions.ts` — Permission + Premium + Slug + Auto-unpublish

### What

Refactor chapter actions for Author access, premium derivation, unique slugs, and auto-unpublish edge case.

### Files

- **Modify**: `src/server/actions/chapters.actions.ts`

### Specific Changes

**Zod schema update:**
```typescript
const createChapterSchema = z.object({
  title: z.string().min(2),
  chapterOrder: z.number().int().min(1).optional(), // OPTIONAL: auto-calculate if omitted
  contentMarkdown: z.string().optional(),
  pdfFileUrl: z.string().url().optional().or(z.literal("")),
  isFreePreview: z.boolean().default(false),
  // REMOVE: isPremium (derived from book), chapterPriceCents (no CHAPTER_PREMIUM)
  // REMOVE: slug (auto-generated), isPublished (auto true)
});
```

**`createChapter` changes:**
- Replace `ensureAdmin()` with `ensureBookOwner(bookId)`
- Auto-generate slug: `generateUniqueSlug(supabase, 'chapters', slugify(title), { scopeColumn: 'book_id', scopeValue: bookId })`
- Auto-calculate `chapter_order`: `SELECT MAX(chapter_order) FROM chapters WHERE book_id` → max + 1 (if not provided)
- Derive `is_premium`: lookup book → `book.premium_mode === 'PREMIUM' && !isFreePreview`
- Set `is_published = true` by default
- Set `chapter_price_cents = null` (no chapter-level pricing)
- Revalidate `/author/books`

**`updateChapter` changes:**
- Lookup `chapter.book_id` first
- `ensureBookOwner(chapter.book_id)`
- Use `generateUniqueSlug()` when title changes (with `excludeId`, scoped by `book_id`)
- Re-derive `is_premium` if `isFreePreview` changes

**`deleteChapter` changes:**
- Lookup `chapter.book_id` first
- `ensureBookOwner(chapter.book_id)`
- After delete: count remaining chapters
- If 0 AND book `is_published = true`:
  - Set `is_published = false` on the book
  - Return message "Chuong cuoi cung da bi xoa, sach da chuyen ve trang thai draft"
- After delete: reorder remaining chapters to fill gap (optional, but nice UX)
- Revalidate `/author/books`

**New action `reorderChapters(bookId: string, chapterIds: string[])`** (optional P2):
- `ensureBookOwner(bookId)`
- Update `chapter_order` for each chapter based on array position
- This enables drag-and-drop reorder in UI

### Depends on

- Task 3 (auth helpers)
- Task 4 (slug utility)
- Task 5 (book actions for `togglePublishBook` reference)

### Verification

1. `npx tsc --noEmit` compiles
2. Test: Author creates chapter → auto `chapter_order` increments
3. Test: Author creates chapter with duplicate title in same book → slug suffix
4. Test: Delete last chapter of published book → book becomes draft
5. Test: Chapter in PREMIUM book → `is_premium = true` auto-derived

### Acceptance Criteria

- FR-102: Author CRUD chapter with title, chapter_order, content_markdown OR pdf_file_url
- FR-103: `is_free_preview` toggle
- NFR-103: Chapter slug auto-generated, URL-safe
- Edge Case: Author xoa chapter cuoi cung cua sach da xuat ban → auto unpublish

---

## Task 7: Refactor `categories.actions.ts` — Delete Warning + Book Count

### What

Add book count check before category deletion and create helper action for the UI to show warnings.

### Files

- **Modify**: `src/server/actions/categories.actions.ts`

### Specific Changes

**New action `getCategoryBookCount(categoryId: string)`:**
```typescript
export async function getCategoryBookCount(
  categoryId: string
): Promise<ActionResult<{ count: number }>>
```
- `ensureAdmin()`
- Query: `SELECT count(*) FROM book_categories WHERE category_id = categoryId`
- Return `{ count }`

**`deleteCategory` changes:**
- Add `force?: boolean` parameter
- If `!force`:
  - Check book count via `getCategoryBookCount()`
  - If count > 0 → return `{ success: false, error: "Danh muc co {count} sach. Xac nhan xoa?", data: { bookCount: count } }`
  - Special return type to indicate "needs confirmation"
- If `force`:
  - Delete `book_categories` rows first (cascade should handle, but explicit is safer)
  - Delete category
- Revalidate paths

**`createCategory` and `updateCategory` — use unique slugs:**
- Replace `slugify(name)` with `generateUniqueSlug(supabase, 'categories', slugify(name))` in `createCategory`
- Use `generateUniqueSlug(supabase, 'categories', slugify(name), { excludeId: categoryId })` in `updateCategory`

### Depends on

- Task 1 (DB)
- Task 4 (slug utility for `generateUniqueSlug`)

### Verification

1. Test: Delete category with 0 books → succeeds immediately
2. Test: Delete category with 3 books, `force=false` → returns warning with count
3. Test: Delete category with 3 books, `force=true` → deletes, books still exist but lose category

### Acceptance Criteria

- FR-106: Admin CRUD categories
- US4-AC3: Category with no books → direct delete
- US4-AC4: Category with books → warning + confirmation

---

## Task 8: Refactor `users.actions.ts` — Role Dropdown + Author Profile Auto-create

### What

Update user role management to support the full READER/AUTHOR/ADMIN dropdown and auto-create `author_profiles` when promoting to AUTHOR.

### Files

- **Modify**: `src/server/actions/users.actions.ts`

### Specific Changes

**`updateUserRole` changes:**
- Current: simple toggle ADMIN ↔ READER
- New: accept any valid role from `["READER", "AUTHOR", "ADMIN"]`
- When changing to `AUTHOR`:
  - Check if `author_profiles` exists for this user
  - If not → auto-create: `INSERT INTO author_profiles (user_id, pen_name) VALUES (userId, profile.name)`
  - This ensures the user can immediately use author features
- When changing from `AUTHOR` to `READER`:
  - Keep `author_profiles` (don't delete — preserve data)
  - Only change `profiles.role`
- Prevent demoting self (admin can't remove own ADMIN role)

### Depends on

- Task 1 (DB)

### Verification

1. Test: Admin changes READER → AUTHOR → verify `author_profiles` created
2. Test: Admin changes AUTHOR → READER → verify `author_profiles` still exists
3. Test: Admin changes READER → ADMIN → works
4. Test: Admin tries to demote self → error

### Acceptance Criteria

- FR-108: Admin can change roles (READER ↔ AUTHOR ↔ ADMIN)
- US5-AC2: Role change to AUTHOR auto-creates author_profiles

---

## Task 9: File Upload — Supabase Storage Component

### What

Create the `<FileUpload />` client component for direct browser-to-Supabase-Storage uploads with progress bar and retry. Also update the fallback `/api/upload` route.

### Files

- **Create**: `src/components/ui/FileUpload.tsx`
- **Modify**: `src/lib/supabase/client.ts` (add storage helper exports)
- **Modify**: `src/app/api/upload/route.ts`

### Implementation Details

**`src/lib/supabase/client.ts`** — add helper:
```typescript
export function getStoragePublicUrl(bucket: string, path: string): string {
  const supabase = createSupabaseBrowser();
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
```

**`src/components/ui/FileUpload.tsx`**:
```typescript
"use client";

interface FileUploadProps {
  bucket: "covers" | "chapters" | "avatars";
  maxSizeMB: number;
  accept: string;                    // e.g. "image/png,image/jpeg,image/webp"
  onUploadComplete: (url: string) => void;
  onError?: (error: string) => void;
  preview?: boolean;                 // Show image preview after upload
  currentUrl?: string;               // Show existing file
  label?: string;
}
```

Features to implement:
- File input with `accept` attribute for MIME filtering
- Client-side size check: `if (file.size > maxSizeMB * 1024 * 1024)` → show error
- Generate path: `{bucket}/{userId}/{timestamp}-{hash}.{ext}`
  - userId from `supabase.auth.getUser()`
  - hash from `crypto.randomUUID().slice(0, 8)`
- Upload via `supabase.storage.from(bucket).upload(path, file, { upsert: false })`
- Track progress using `onUploadProgress` callback (Supabase JS v2+)
- Show `<ProgressBar />` component during upload (reuse existing `src/components/ui/ProgressBar.tsx`)
- On success: call `onUploadComplete(publicUrl)` with the full public URL
- On error: show error message + "Thu lai" (Retry) button
- If `preview === true` and bucket is image type → show `<img>` preview after upload
- If `currentUrl` provided → show current image/file link with "Thay doi" button

**`src/app/api/upload/route.ts`** changes:
- Change permission check: `role === 'ADMIN' || role === 'AUTHOR'` (not just ADMIN)
- Differentiate max size: images → 5MB, PDF → 50MB
- This route is fallback only; primary upload path is client-side

### Depends on

- Task 1 (Storage buckets must exist)
- Task 3 (auth context for userId)

### Verification

1. `npx tsc --noEmit` compiles
2. Manual test: Upload a 3MB PNG → verify appears in Supabase Storage `covers` bucket
3. Manual test: Upload a 6MB PNG → verify client-side error "Kich thuoc tep vuot qua gioi han 5MB"
4. Manual test: Upload a 30MB PDF → verify succeeds in `chapters` bucket
5. Manual test: Upload a non-image to `covers` → verify rejection
6. Verify progress bar shows during upload
7. Verify retry button appears on network failure

### Acceptance Criteria

- FR-109: Upload to Supabase Storage (not local filesystem)
- NFR-102: Progress bar + retry on error
- Edge Case: Upload anh bia sai dinh dang → error message
- Edge Case: Upload PDF > 50MB → error message

---

## Task 10: Author Book Form Component

### What

Create the Author-facing book form component with category multi-select, cover image upload, and 2-value premium mode selector. This replaces the admin `BookForm` for author flows.

### Files

- **Create**: `src/components/author/AuthorBookForm.tsx`
- **Create**: `src/components/ui/CategoryMultiSelect.tsx`
- **Create**: `src/components/author/PublishToggle.tsx`

### Implementation Details

**`src/components/ui/CategoryMultiSelect.tsx`**:
- Client component
- Props: `categories: Category[]`, `selectedIds: string[]`, `onChange: (ids: string[]) => void`
- Render as a list of checkboxes or a multi-select dropdown
- Fetch categories via `getAllCategories()` in the parent page (server component)

**`src/components/author/AuthorBookForm.tsx`**:
- Client component
- Props:
  ```typescript
  interface AuthorBookFormProps {
    initialValues?: {
      id?: string;
      title?: string;
      description?: string;
      coverImageUrl?: string;
      formatType?: "PDF" | "MARKDOWN" | "MIXED";
      premiumMode?: "FREE" | "PREMIUM";
      bookPriceCents?: number;
      categoryIds?: string[];
    };
    categories: Category[];  // passed from server component
  }
  ```
- Form fields:
  - Title (Input, required)
  - Description (Textarea)
  - Cover Image (`<FileUpload bucket="covers" />` — NOT a URL text input)
  - Format Type (Select: MARKDOWN | PDF | MIXED)
  - Premium Mode (Select: 2 options — "Mien phi" / "Premium")
  - Price (Input number, shown only when premiumMode === "PREMIUM", required > 0)
  - Categories (`<CategoryMultiSelect />`)
- On submit: call `createBook(...)` or `updateBook(bookId, ...)`
- NO `authorId` field — removed from form, auto-set by action
- NO `slug` field — auto-generated by action
- After success: redirect to `/author/books/{bookId}/chapters`

**`src/components/author/PublishToggle.tsx`**:
- Client component
- Props: `bookId: string`, `isPublished: boolean`
- Shows button: "Xuat ban" (if draft) or "Huy xuat ban" (if published)
- Calls `togglePublishBook(bookId)` on click
- Shows error message if validation fails (e.g., 0 chapters)
- Shows success feedback with state change

### Depends on

- Task 5 (books actions with new permission model)
- Task 7 (categories actions for `getAllCategories`)
- Task 9 (FileUpload component)

### Verification

1. `npx tsc --noEmit` compiles
2. Render form → verify 2 premium mode options (not 3)
3. Select PREMIUM → verify price field appears
4. Upload cover image → verify FileUpload component works
5. Select multiple categories → verify IDs passed correctly
6. Submit → verify `authorId` not in request payload

### Acceptance Criteria

- FR-101: Author creates book with title, description, cover image, format_type, premium_mode
- FR-104: Premium mode selector shows FREE/PREMIUM
- FR-107: Category multi-select for N-N relationship
- US1-AC2: Cover image upload via Supabase Storage
- US1-AC3: Premium mode + price
- US1-AC4: Free mode → price = 0

---

## Task 11: Author Chapter Form Component

### What

Create the Author-facing chapter form with Markdown editor, PDF upload, and free preview toggle.

### Files

- **Create**: `src/components/author/AuthorChapterForm.tsx`

### Implementation Details

```typescript
interface AuthorChapterFormProps {
  bookId: string;
  bookPremiumMode: "FREE" | "PREMIUM";
  initialValues?: {
    id?: string;
    title?: string;
    chapterOrder?: number;
    contentMarkdown?: string;
    pdfFileUrl?: string;
    isFreePreview?: boolean;
  };
  nextChapterOrder: number;  // auto-calculated by parent page
}
```

- Form fields:
  - Title (Input, required)
  - Chapter Order (Input number, default = `nextChapterOrder`, editable)
  - Content type toggle: "Markdown" / "PDF" (radio or tab)
  - If Markdown: `<Textarea>` with large area (can enhance later with MD editor)
  - If PDF: `<FileUpload bucket="chapters" maxSizeMB={50} accept="application/pdf" />`
  - Free Preview toggle (checkbox) — only shown if book is PREMIUM
  - Show info text: "Chuong nay se la mien phi cho doc gia xem truoc" when checked
- NO `isPremium` checkbox — derived from book's premium_mode
- NO `chapterPriceCents` field — removed (no CHAPTER_PREMIUM)
- On submit: call `createChapter(bookId, ...)` or `updateChapter(chapterId, ...)`
- After success: redirect back to chapters list

### Depends on

- Task 6 (chapter actions)
- Task 9 (FileUpload component)

### Verification

1. `npx tsc --noEmit` compiles
2. Render form for PREMIUM book → verify "Free Preview" checkbox visible
3. Render form for FREE book → verify "Free Preview" checkbox hidden (all chapters are free)
4. Submit with Markdown content → verify saved
5. Submit with PDF upload → verify file URL saved
6. Edit existing chapter → verify initial values populated

### Acceptance Criteria

- FR-102: Author creates chapter with title, content_markdown OR pdf_file_url
- FR-103: `is_free_preview` toggle
- US2-AC1: Markdown chapter creation
- US2-AC2: PDF chapter upload (<=50MB)
- US2-AC3: Free preview toggle
- US2-AC5: Edit chapter (title, content, PDF replacement)

---

## Task 12: Author Pages & Routes

### What

Create all author-facing page routes and wire them to the new components.

### Files

- **Create**: `src/app/(main)/author/books/new/page.tsx`
- **Create**: `src/app/(main)/author/books/[bookId]/edit/page.tsx`
- **Create**: `src/app/(main)/author/books/[bookId]/chapters/page.tsx`
- **Create**: `src/app/(main)/author/books/[bookId]/chapters/new/page.tsx`
- **Create**: `src/app/(main)/author/books/[bookId]/chapters/[chapterId]/edit/page.tsx`
- **Modify**: `src/app/(main)/author/books/page.tsx`
- **Modify**: `src/app/(main)/author/edit/page.tsx`
- **Modify**: `src/components/author/AuthorEditForm.tsx`
- **Modify**: `src/server/actions/authors.actions.ts`

### Implementation Details

**`/author/books/new/page.tsx`** (AuthorBookNewPage):
- Server component
- Fetch all categories via `getAllCategories()`
- Render `<AuthorBookForm categories={categories} />`

**`/author/books/[bookId]/edit/page.tsx`** (AuthorBookEditPage):
- Server component
- Fetch book by `getBookById(bookId)` — verify ownership in component or via action
- Fetch categories via `getAllCategories()`
- Fetch current book's category IDs via query
- Render `<AuthorBookForm initialValues={...} categories={categories} />`
- Render `<PublishToggle bookId={bookId} isPublished={book.is_published} />`

**`/author/books/[bookId]/chapters/page.tsx`** (AuthorChaptersPage):
- Server component
- Fetch book + chapters via `getBookWithChaptersList(bookId)`
- Display chapter list with:
  - Chapter title, order, status badges (Free Preview, Premium)
  - Edit link → `/author/books/{bookId}/chapters/{chapterId}/edit`
  - Delete button (client component with confirmation)
  - "Them chuong moi" button → `/author/books/{bookId}/chapters/new`
- Show PublishToggle at top

**`/author/books/[bookId]/chapters/new/page.tsx`** (AuthorChapterNewPage):
- Server component
- Fetch book (for `premium_mode`)
- Calculate next chapter order: `MAX(chapter_order) + 1`
- Render `<AuthorChapterForm bookId={bookId} bookPremiumMode={book.premium_mode} nextChapterOrder={next} />`

**`/author/books/[bookId]/chapters/[chapterId]/edit/page.tsx`** (AuthorChapterEditPage):
- Server component
- Fetch chapter by `getChapterById(bookId, chapterId)`
- Fetch book for `premium_mode`
- Render `<AuthorChapterForm initialValues={...} bookId={bookId} ... />`

**Modify `/author/books/page.tsx`**:
- Replace `getAuthorOwnBooks()` with new `getAuthorAllBooks()` (includes drafts)
- Change "Tao sach moi" link from `/admin/books/new` to `/author/books/new`
- Show badge per book: "Draft" (gray) / "Da xuat ban" (green)
- Add "Quan ly chuong" link per book → `/author/books/{bookId}/chapters`
- Add "Chinh sua" link per book → `/author/books/{bookId}/edit`

**Assess `/author/my-books/page.tsx`**:
- This page is redundant with the updated `/author/books/page.tsx` — either redirect it to `/author/books` or remove it

**Modify `/author/edit/page.tsx`** & **`AuthorEditForm.tsx`**:
- Add `social_links` fields to the form:
  - Website (Input)
  - Facebook (Input)
  - Twitter (Input)
- Store as JSON object: `{ website: "...", facebook: "...", twitter: "..." }`
- Pass to `updateAuthorProfile({ ..., social_links })`
- Add avatar upload using `<FileUpload bucket="avatars" />`

**Modify `authors.actions.ts`**:
- `updateAuthorProfile`: accept `social_links` in input type
- `getAuthorOwnProfile`: include `social_links` in select query
- New `getAuthorAllBooks()`: fetch all books (draft + published) for current author

### Depends on

- Task 5 (book actions)
- Task 6 (chapter actions)
- Task 10 (AuthorBookForm)
- Task 11 (AuthorChapterForm)

### Verification

1. Navigate `/author/books` → see all books (draft + published) with correct badges
2. Click "Tao sach moi" → navigates to `/author/books/new`
3. Create book → redirects to chapters page
4. Add 3 chapters (1 markdown, 1 PDF, 1 markdown) → verify order
5. Mark chapter 1 as free preview → verify badge
6. Go to book edit → publish → verify success
7. Go to `/author/edit` → update social links → verify saved
8. Upload avatar via FileUpload → verify in Supabase Storage

### Acceptance Criteria

- FR-101: Full author book creation flow
- FR-102: Full chapter CRUD flow
- FR-103: Free preview in chapter form
- FR-105: Publish/unpublish via PublishToggle
- FR-110: Author profile with pen_name, bio, avatar, social_links
- SC-101: Author can create book with 5 chapters and publish in <10 min
- US2-AC4: Chapter reorder (manual input or future drag-drop)
- US2-AC6: Delete chapter

---

## Task 13: Admin Pages — Role Dropdown, Category Delete Warning, Soft Delete

### What

Update admin UI pages to match the design spec: role dropdown, category delete confirmation, and reflect the soft-delete book behavior.

### Files

- **Modify**: `src/app/(admin)/admin/users/page.tsx`
- **Modify**: `src/app/(admin)/admin/categories/page.tsx`
- **Modify**: `src/app/(admin)/admin/books/page.tsx` (if exists) or admin book management
- **Create**: `src/components/admin/UserRoleSelect.tsx` (client component)
- **Create**: `src/components/admin/CategoryDeleteButton.tsx` (client component)

### Implementation Details

**`src/components/admin/UserRoleSelect.tsx`**:
- Client component
- Props: `userId: string`, `currentRole: UserRole`
- Renders `<Select>` with options: READER, AUTHOR, ADMIN
- On change: call `updateUserRole(userId, newRole)`
- Show loading state during transition
- Show success/error feedback

**`/admin/users/page.tsx` changes**:
- Replace the current "Doi vai tro" toggle button with `<UserRoleSelect />`
- The toggle currently flips ADMIN ↔ READER — replace with proper dropdown
- Keep the "Vo hieu hoa / Kich hoat" toggle as-is

**`src/components/admin/CategoryDeleteButton.tsx`**:
- Client component
- Props: `categoryId: string`, `categoryName: string`
- On click:
  1. Call `getCategoryBookCount(categoryId)`
  2. If count === 0 → call `deleteCategory(categoryId, true)` directly
  3. If count > 0 → show `window.confirm("Danh muc '{name}' co {count} sach. Xac nhan xoa?")` or modal
  4. If confirmed → call `deleteCategory(categoryId, true)`
- Show loading state

**`/admin/categories/page.tsx` changes**:
- Replace the inline delete `<form>` with `<CategoryDeleteButton />`
- This ensures the warning dialog is shown before deletion

**Admin books page** (if not already handled):
- Book deletion now uses soft-delete via action — no UI change needed, just verify the message is shown

### Depends on

- Task 7 (categories action with getCategoryBookCount + force param)
- Task 8 (users action with full role support + auto author_profiles)

### Verification

1. `/admin/users` → verify dropdown with 3 role options per user
2. Change READER → AUTHOR → verify `author_profiles` row created
3. Change AUTHOR → READER → verify `author_profiles` preserved
4. `/admin/categories` → delete category with books → verify warning dialog
5. Confirm delete → verify category deleted, books still exist
6. Delete category without books → verify immediate deletion

### Acceptance Criteria

- FR-106: Admin CRUD categories with delete warning
- FR-108: Admin manages users with role dropdown
- US4-AC3: Delete empty category
- US4-AC4: Delete category with books → warning
- US5-AC1: User list with pagination
- US5-AC2: Role change with author_profiles auto-create
- SC-102: Admin creates categories, assigns to books, sees filter results in <3 min
- SC-103: Admin changes role and locks user in <1 min

---

## Task 14: Middleware — Author Route Protection

### What

Update `middleware.ts` to protect `/author/*` routes (in addition to existing `/admin/*` protection).

### Files

- **Modify**: `src/middleware.ts`

### Specific Changes

Current middleware only handles `/admin/*`. Add `/author/*` protection:

```typescript
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  
  const isAdminRoute = pathname.startsWith("/admin");
  const isAuthorRoute = pathname.startsWith("/author");
  
  if (!isAdminRoute && !isAuthorRoute) {
    return NextResponse.next({ request: req });
  }

  // ... Supabase client setup (existing code) ...

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/auth/login", req.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (isAdminRoute && profile?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  if (isAuthorRoute) {
    // Allow /author/register for any authenticated user
    if (pathname === "/author/register") {
      return supabaseResponse;
    }
    
    // For all other /author/* routes: require AUTHOR or ADMIN role
    if (profile?.role !== "AUTHOR" && profile?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/author/register", req.url));
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/admin/:path*", "/author/:path*"],
};
```

### Depends on

- Task 1 (DB with proper roles)
- Task 12 (author routes must exist)

### Verification

1. Unauthenticated user visits `/author/books` → redirected to `/auth/login`
2. READER visits `/author/books` → redirected to `/author/register`
3. AUTHOR visits `/author/books` → allowed
4. ADMIN visits `/author/books` → allowed
5. READER visits `/author/register` → allowed
6. `/admin/*` routes still work as before (ADMIN only)

### Acceptance Criteria

- NFR-104: Admin panel ADMIN-only
- Design spec §1: `/author/*` routes require AUTHOR or ADMIN
- Middleware correctly redirects to `/author/register` for READER role

---

## Task 15: End-to-End Verification & Admin BookForm Update

### What

Final verification pass plus update to the existing admin `BookForm.tsx` to use 2 premium modes (consistency with the rest of the system).

### Files

- **Modify**: `src/components/admin/BookForm.tsx`
- **Modify**: `src/components/admin/ChapterForm.tsx`

### Specific Changes

**`src/components/admin/BookForm.tsx`**:
- Change `PremiumMode` type: `"FREE" | "PREMIUM"` (remove `BOOK_PREMIUM`, `CHAPTER_PREMIUM`)
- Update Select options:
  ```tsx
  <Select label="Che do premium" value={premiumMode} onChange={...}>
    <option value="FREE">Mien phi</option>
    <option value="PREMIUM">Premium</option>
  </Select>
  ```
- Remove `authorId` manual input for admin → keep it (admin can assign any author)
- But change to a select/search of existing authors (nice-to-have, not blocking)

**`src/components/admin/ChapterForm.tsx`**:
- Remove `isPremium` checkbox (derived from book)
- Remove `chapterPriceCents` if present
- Keep `isFreePreview` checkbox

### Full E2E Verification Checklist

Run each scenario manually:

| # | Scenario | Steps | Expected | Covers |
|---|----------|-------|----------|--------|
| 1 | Author creates book | Login as AUTHOR → /author/books/new → fill form → submit | Book created as draft, slug auto-generated | FR-101, SC-105 |
| 2 | Author uploads cover | In book form → use FileUpload → upload PNG | File in Supabase Storage, URL saved | FR-109, NFR-102 |
| 3 | Author adds chapters | /author/books/{id}/chapters/new → add 3 chapters | Chapters created with correct order | FR-102 |
| 4 | Free preview | Mark chapter 1 as free preview | `is_free_preview = true` | FR-103 |
| 5 | Publish book | Click "Xuat ban" on book with chapters | `is_published = true` | FR-105 |
| 6 | Publish empty book | Try publish book with 0 chapters | Error: "Sach can co it nhat 1 chuong" | Edge Case |
| 7 | Unpublish | Click "Huy xuat ban" | `is_published = false` | FR-105 |
| 8 | Admin categories | /admin/categories → create 3 categories | Categories created | FR-106 |
| 9 | Assign categories | Edit book → select 2 categories | `book_categories` rows created | FR-107 |
| 10 | Admin users | /admin/users → change READER → AUTHOR | Role changed, author_profiles created | FR-108 |
| 11 | Lock user | /admin/users → toggle active | `is_active = false` | FR-108 |
| 12 | Delete cat with books | Delete category with assigned books | Warning dialog shown | Edge Case |
| 13 | Delete book with purchases | Admin deletes purchased book | Soft delete (is_published=false) | Edge Case |
| 14 | Delete last chapter | Delete only chapter of published book | Book becomes draft | Edge Case |
| 15 | Slug duplicate | Create 2 books with same title | Second gets `-2` suffix | SC-105 |
| 16 | Author profile | /author/edit → update social links, avatar | Saved correctly | FR-110 |
| 17 | Permission: other's book | Author tries to edit another's book | Error: "Ban khong co quyen" | NFR-104 |
| 18 | Middleware: READER | READER visits /author/books | Redirect to /author/register | NFR-104 |

### Depends on

- All tasks (1-14)

### Verification

- All 18 E2E scenarios pass
- `npx tsc --noEmit` — zero errors
- `npx next build` — successful build
- No console errors in browser during scenarios

### Acceptance Criteria

- SC-101: Author creates book with 5 chapters (mix MD + PDF) and publishes in <10 min
- SC-102: Admin creates 5 categories, assigns to 3 books, filters in <3 min
- SC-103: Admin changes role and locks user in <1 min
- SC-104: PDF 20MB uploads in <10s on 4G
- SC-105: Slug handles Vietnamese, special chars, duplicates
- All FR-101 to FR-110 covered
- All NFR-101 to NFR-104 covered
- All 7 edge cases covered

---

## Summary — Parallelization Map

```
Phase 1 (Sequential — Foundation):
  Task 1  → Task 2 → Task 3

Phase 2 (Parallel — Utilities + Actions):
  [Task 4]  can run parallel with Task 3
  Task 5 + Task 6 (after Task 3 + Task 4 complete)
  [Task 7] + [Task 8] can run parallel with each other (after Task 1)

Phase 3 (Parallel — Components):
  Task 9  (after Task 1)
  Task 10 (after Task 5, 7, 9)
  Task 11 (after Task 6, 9)

Phase 4 (Parallel — Pages):
  [Task 12] + [Task 13] can run parallel with each other

Phase 5 (Sequential — Finalization):
  Task 14 (after Task 12)
  Task 15 (after all)
```

### Tasks that CAN be parallelized

| Group | Tasks | Reason |
|-------|-------|--------|
| A | Task 3 + Task 4 | Independent: auth helpers vs slug utility |
| B | Task 7 + Task 8 | Independent: categories vs users actions |
| C | Task 10 + Task 11 | Independent: book form vs chapter form components |
| D | Task 12 + Task 13 | Independent: author pages vs admin pages |

### Full Spec Coverage Matrix

| Requirement | Task(s) |
|---|---|
| FR-101 | 3, 5, 10, 12 |
| FR-102 | 3, 6, 11, 12 |
| FR-103 | 6, 11 |
| FR-104 | 1, 2, 5, 10, 15 |
| FR-105 | 5, 10, 12 |
| FR-106 | 7, 13 |
| FR-107 | 5, 10, 12 |
| FR-108 | 8, 13 |
| FR-109 | 1, 9, 10, 11 |
| FR-110 | 2, 12 |
| NFR-101 | 5, 6 (direct Supabase) |
| NFR-102 | 9 |
| NFR-103 | 4 |
| NFR-104 | 1, 3, 14 |
| SC-101 | 15 (E2E) |
| SC-102 | 15 (E2E) |
| SC-103 | 15 (E2E) |
| SC-104 | 9, 15 (E2E) |
| SC-105 | 4, 15 (E2E) |
| Edge: 0 chapter publish | 5 |
| Edge: wrong image format | 9 |
| Edge: PDF > 50MB | 9 |
| Edge: slug duplicate | 4, 5, 6 |
| Edge: delete book with purchase | 5 |
| Edge: delete last chapter | 6 |
| Edge: delete category with books | 7, 13 |

### Design Spec Section ↔ Task Mapping

| Design Section | Tasks |
|---|---|
| §1 Permission & Authorization | 3, 5, 6, 14 |
| §2 Premium Mode & Schema | 1, 2, 5, 15 |
| §3 Upload Supabase Storage | 1, 9 |
| §4 Slug Unique Auto-suffix | 4, 5, 6 |
| §5 Author Pages | 10, 11, 12 |
| §6 Admin Improvements | 7, 8, 13 |
| §7 Edge Cases & Business Logic | 5, 6, 7, 9, 15 |
