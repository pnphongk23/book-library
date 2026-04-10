# Plan Review: Feature 1 — Quan ly Noi dung Sach

**Reviewed**: 2026-04-09  
**Plan**: `docs/superpowers/plans/2026-04-09-feature-1-quan-ly-plan.md`  
**Design**: `docs/superpowers/specs/2026-04-09-feature-1-quan-ly-design.md`  
**Spec**: `docs/specs/feature-1-quan-ly-noi-dung-sach.md`  
**Reviewer**: Claude Opus 4 (1M context)

---

## 1. Summary: PASS with Required Fixes

The plan is **comprehensive, well-structured, and largely correct**. It maps 1:1 to all 7 design sections, covers all 10 FRs, 4 NFRs, 7 edge cases, and 5 success criteria. Task dependencies are logical, parallelization is identified, and implementation details are specific enough for independent execution.

However, **2 critical issues** must be fixed before implementation, plus 4 medium and 3 minor issues found.

---

## 2. Coverage Matrix

### Functional Requirements (10/10)

| Requirement | Description | Task(s) | Status |
|---|---|---|---|
| FR-101 | Author tao sach moi | 3, 5, 10, 12 | ✅ |
| FR-102 | Author CRUD chapter | 3, 6, 11, 12 | ✅ |
| FR-103 | Free preview | 6, 11 | ✅ |
| FR-104 | Premium mode FREE/PREMIUM | 1, 2, 5, 10, 15 | ✅ |
| FR-105 | Xuat ban/huy xuat ban | 5, 10, 12 | ✅ |
| FR-106 | Admin CRUD categories | 7, 13 | ✅ |
| FR-107 | N-N book <-> categories | 5, 10, 12 | ✅ |
| FR-108 | Admin quan ly users | 8, 13 | ✅ |
| FR-109 | Upload Supabase Storage | 1, 9, 10, 11 | ✅ |
| FR-110 | Author ho so | 2, 12 | ✅ |

### Non-Functional Requirements (4/4)

| Requirement | Description | Task(s) | Status |
|---|---|---|---|
| NFR-101 | <=2s response | 5, 6 (direct Supabase) | ✅ (inherent) |
| NFR-102 | Upload progress bar + retry | 9 | ✅ |
| NFR-103 | Slug URL-safe | 4 | ✅ |
| NFR-104 | Admin panel ADMIN-only | 1, 3, 14 | ✅ |

### Edge Cases (7/7)

| Edge Case | Task(s) | Status |
|---|---|---|
| Sach 0 chapter -> khong cho xuat ban | 5 (togglePublishBook) | ✅ |
| Upload anh sai format | 9 (FileUpload client-side) | ✅ |
| Upload PDF > 50MB | 9 (FileUpload client-side + bucket limit) | ✅ |
| Slug trung -> auto suffix | 4, 5, 6 | ✅ |
| Admin xoa sach co purchase -> soft delete | 5 (deleteBook) | ✅ |
| Author xoa chapter cuoi sach published -> auto unpublish | 6 (deleteChapter) | ✅ |
| Danh muc xoa khi co sach -> canh bao | 7, 13 (CategoryDeleteButton) | ✅ |

### Success Criteria (5/5)

| Criterion | Task(s) | Status |
|---|---|---|
| SC-101 | 12, 15 (E2E scenario #1-5) | ✅ |
| SC-102 | 13, 15 (E2E scenario #8-9) | ✅ |
| SC-103 | 13, 15 (E2E scenario #10-11) | ✅ |
| SC-104 | 9, 15 (E2E) | ✅ |
| SC-105 | 4, 15 (E2E scenario #15) | ✅ |

---

## 3. Issues Found

### CRITICAL-1: Admin Book Creation Flow Broken by `authorId` Removal

**Location**: Task 5

**Problem**: Task 5 removes `authorId` from `createBookSchema` and replaces `ensureAdmin()` with `ensureAuthor()`, auto-setting `author_id` from `authorProfile.id`. However, the admin book creation flow (`/admin/books/new` -> `BookForm.tsx` -> `createBook()`) requires admin to assign books to **any** author, not just themselves.

Task 15 explicitly says "Remove `authorId` manual input for admin -> **keep it** (admin can assign any author)", which contradicts Task 5 removing it from the schema.

**Impact**: Admin cannot create books on behalf of authors. The existing admin CRUD books feature breaks.

**Fix Required**: In Task 5, keep `authorId` as an **optional** field in the schema:
```typescript
const createBookSchema = z.object({
  authorId: z.string().uuid().optional(), // ADMIN can specify, AUTHOR auto-set
  // ... rest of fields
});
```

In `createBook` logic:
- If role === AUTHOR: ignore any passed `authorId`, auto-set from `authorProfile.id`
- If role === ADMIN and `authorId` provided: use it (verify the author exists)
- If role === ADMIN and no `authorId`: return error "Admin phai chon tac gia"

Same pattern for `updateBook` and `deleteBook` — ADMIN should use `ensureAdmin()` (not `ensureBookOwner()`) since admin can manage any book.

### CRITICAL-2: `ensureAuthor()` ADMIN Bypass Has Null `authorProfile` Problem

**Location**: Task 3

**Problem**: The edge case note says "User is ADMIN but has no `author_profiles` -> `ensureAuthor()` should still work (ADMIN bypass)". But `ensureAuthor()` returns `{ user, profile, authorProfile, supabase }` and downstream code (`createBook`) uses `authorProfile.id` to set `author_id`.

If ADMIN has no `author_profiles`, `authorProfile` is null, causing a runtime error.

**Impact**: ADMIN users who are not also authors cannot use any author action.

**Fix Required**: Clarify in Task 3 that:
- `ensureAuthor()`: ADMIN bypass means ADMIN passes the role check, but still try to fetch `author_profiles`. If not found for ADMIN, set `authorProfile = null` (typed as `AuthorProfile | null`).
- In `createBook` (Task 5): ADMIN with null `authorProfile` MUST provide `authorId` parameter (see CRITICAL-1 fix). AUTHOR must have valid `authorProfile`.
- In `ensureBookOwner()`: ADMIN bypasses ownership entirely (no `authorProfile` needed).

### MEDIUM-1: `getAuthorAllBooks()` Function Location Inconsistency

**Location**: Task 5 vs Task 12

**Problem**: Task 5 describes `getAuthorAllBooks()` as a new action in `books.actions.ts`. Task 12 says to modify `authors.actions.ts` and adds "New `getAuthorAllBooks()`" there too.

The existing `getAuthorOwnBooks()` is in `authors.actions.ts`. For consistency, the new function should be in the same file.

**Fix Required**: Remove `getAuthorAllBooks()` from Task 5's files list. Keep it only in Task 12 under `authors.actions.ts` modifications.

### MEDIUM-2: Storage Bucket SQL Commented Out in Migration

**Location**: Task 1, SQL Content

**Problem**: The storage bucket creation SQL is commented out with a note "run via Supabase dashboard or supabase CLI". This makes the migration non-reproducible and requires manual steps.

**Fix Required**: Either:
1. Uncomment the SQL and add it to the migration (preferred for reproducibility), or
2. Add a separate "Manual Setup" section to Task 1 with exact Supabase CLI commands

### MEDIUM-3: Category Slug Uniqueness Not Applied

**Location**: Task 4 vs Task 7

**Problem**: `generateUniqueSlug()` in Task 4 supports `"categories"` table, but Task 7 (`categories.actions.ts` refactor) does not mention using `generateUniqueSlug()` for category creation/update. The existing `createCategory` uses raw `slugify()` with no uniqueness check.

**Fix Required**: Add to Task 7: "Use `generateUniqueSlug(supabase, 'categories', slugify(name))` in `createCategory` and `updateCategory`."

### MEDIUM-4: Existing `/author/my-books/page.tsx` Not Addressed

**Location**: Task 12

**Problem**: The codebase has both `/author/books/page.tsx` and `/author/my-books/page.tsx`. Task 12 modifies `/author/books/page.tsx` to show all books (draft + published). The `/author/my-books/page.tsx` file is not mentioned — it could cause confusion or duplicate functionality.

**Fix Required**: Add to Task 12: "Assess `/author/my-books/page.tsx` — if redundant with updated `/author/books/page.tsx`, redirect or remove."

### MINOR-1: RLS Policy Redundancy in Migration

**Location**: Task 1, SQL

The plan creates both `"Author can view own profile"` (SELECT WHERE `user_id = auth.uid()`) and `"Public can view author profiles"` (SELECT WHERE `true`). The latter makes the former redundant for SELECT operations.

**Recommendation**: Remove the `"Author can view own profile"` SELECT policy since public read is sufficient.

### MINOR-2: Migration Lacks Idempotency Guards

**Location**: Task 1, SQL

The migration doesn't include `DROP POLICY IF EXISTS` before `CREATE POLICY`, or `DO $$ ... $$` guards for the enum rename. If run twice, it will fail.

**Recommendation**: Add idempotency checks:
```sql
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'premium_mode_old') THEN
    -- skip rename, already migrated
  ELSE
    ALTER TYPE premium_mode RENAME TO premium_mode_old;
    -- etc.
  END IF;
END $$;
```

### MINOR-3: `getAuthorProfile()` Doesn't Select `social_links`

**Location**: Existing code (`authors.actions.ts` line 44-46)

The existing `getAuthorProfile()` selects `"id, pen_name, bio, avatar_url, user_id, is_verified"` — missing `social_links`. After Task 2 adds `social_links` to the type, the action query needs updating too.

This is partially covered by Task 12 ("getAuthorOwnProfile: include social_links in select query"), but Task 12's description should be more explicit about updating the SELECT fields in both `getAuthorProfile()` and `getAuthorOwnProfile()`.

---

## 4. Correctness Verification

### File Paths: All Correct

All referenced files verified to exist in codebase:

| Referenced File | Exists | Action |
|---|---|---|
| `src/server/actions/books.actions.ts` | ✅ | Modify |
| `src/server/actions/chapters.actions.ts` | ✅ | Modify |
| `src/server/actions/categories.actions.ts` | ✅ | Modify |
| `src/server/actions/users.actions.ts` | ✅ | Modify |
| `src/server/actions/authors.actions.ts` | ✅ | Modify |
| `src/types/database.types.ts` | ✅ | Modify |
| `src/types/index.ts` | ✅ | Modify |
| `src/lib/utils.ts` | ✅ | Modify |
| `src/middleware.ts` | ✅ | Modify |
| `src/components/admin/BookForm.tsx` | ✅ | Modify |
| `src/components/admin/ChapterForm.tsx` | ✅ | Modify |
| `src/components/author/AuthorEditForm.tsx` | ✅ | Modify |
| `src/app/(main)/author/books/page.tsx` | ✅ | Modify |
| `src/app/(main)/author/edit/page.tsx` | ✅ | Modify |
| `src/app/(admin)/admin/users/page.tsx` | ✅ | Modify |
| `src/app/(admin)/admin/categories/page.tsx` | ✅ | Modify |
| `src/lib/supabase/client.ts` | ✅ | Modify |
| `src/app/api/upload/route.ts` | ✅ | Modify |
| `src/components/ui/ProgressBar.tsx` | ✅ | Reuse |
| `supabase/migrations/001_...` and `002_...` | ✅ | Existing (003 is next) |

New files to create — all parent directories exist:

| New File | Parent Exists |
|---|---|
| `src/lib/auth-helpers.ts` | ✅ `src/lib/` |
| `src/components/ui/FileUpload.tsx` | ✅ `src/components/ui/` |
| `src/components/ui/CategoryMultiSelect.tsx` | ✅ |
| `src/components/author/AuthorBookForm.tsx` | ✅ `src/components/author/` |
| `src/components/author/AuthorChapterForm.tsx` | ✅ |
| `src/components/author/PublishToggle.tsx` | ✅ |
| `src/components/admin/UserRoleSelect.tsx` | ✅ `src/components/admin/` |
| `src/components/admin/CategoryDeleteButton.tsx` | ✅ |
| `supabase/migrations/003_...sql` | ✅ `supabase/migrations/` |
| Author page routes under `src/app/(main)/author/books/...` | ✅ |

### Function Names: All Correct

Verified existing function names match plan references:
- `createBook`, `updateBook`, `deleteBook` — `books.actions.ts`
- `createChapter`, `getBookWithChaptersList`, `getChapterById` — `chapters.actions.ts`
- `createCategory`, `updateCategory`, `deleteCategory`, `getAllCategories` — `categories.actions.ts`
- `getUsers`, `updateUserRole`, `toggleUserActive` — `users.actions.ts`
- `getAuthorOwnBooks`, `getAuthorOwnProfile`, `updateAuthorProfile`, `getCurrentAuthorId` — `authors.actions.ts`
- `slugify` — `utils.ts`
- `createSupabaseServer` — `lib/supabase/server.ts`
- `createSupabaseBrowser` — `lib/supabase/client.ts`

### SQL Correctness

- Enum migration approach (rename old type, create new, alter column) — ✅ correct PostgreSQL pattern
- RLS policy syntax — ✅ correct
- Storage bucket INSERT syntax — ✅ correct (if uncommented)

### Task Ordering: Correct

The dependency graph is logically sound:
- Tasks 1-2 (foundation) -> Tasks 3-4 (utilities) -> Tasks 5-8 (actions) -> Tasks 9-11 (components) -> Tasks 12-13 (pages) -> Task 14 (middleware) -> Task 15 (E2E)

No circular dependencies detected.

### Actionability: Good

Each task has:
- ✅ Clear "What" section
- ✅ Specific files list (create vs modify)
- ✅ Implementation details with code snippets
- ✅ Depends on section
- ✅ Verification steps
- ✅ Acceptance criteria mapped to spec

No vague "update accordingly" instructions found.

---

## 5. Suggestions for Implementation

1. **Consider a separate admin book action vs author book action**: Rather than overloading `createBook` with conditional ADMIN/AUTHOR logic, consider keeping admin CRUD actions intact and creating parallel `authorCreateBook`, `authorUpdateBook` etc. that use the new auth helpers. This avoids breaking the existing admin flow.

2. **Add `updateAuthorProfile` to accept `social_links`**: The existing `updateAuthorProfile` signature is `{ pen_name?, bio?, avatar_url? }`. Task 12 mentions adding social_links but should explicitly update the input type in the action.

3. **Consider using `revalidateTag` instead of `revalidatePath`**: For better caching control across author and admin pages that share data.

4. **Task 9 (FileUpload) — note Supabase JS v2 onUploadProgress**: The plan mentions `onUploadProgress` callback. Verify this is available in the project's Supabase JS version. If using `@supabase/supabase-js` v2.x, the `upload()` method may not support progress callbacks directly — XMLHttpRequest or fetch + ReadableStream may be needed.

5. **Test data seeding**: Consider adding a Task 0.5 for seed data that creates test authors, books, and chapters so E2E verification (Task 15) can run against known state.

---

## 6. Verdict

**Can we proceed to implementation?** **YES, after fixing the 2 critical issues.**

The critical issues (CRITICAL-1 and CRITICAL-2) must be resolved first because they affect the core permission model and would cause runtime errors. The medium issues should be addressed but can be fixed during implementation without blocking.

### Priority of fixes before starting:
1. **CRITICAL-1**: Fix `createBookSchema` to keep optional `authorId` for ADMIN
2. **CRITICAL-2**: Clarify `ensureAuthor()` return type for ADMIN without author_profiles
3. **MEDIUM-1**: Consolidate `getAuthorAllBooks()` location (quick fix)
4. **MEDIUM-2**: Uncomment storage bucket SQL (quick fix)
5. **MEDIUM-3**: Add `generateUniqueSlug` to category actions (quick fix)
6. **MEDIUM-4**: Address `/author/my-books/page.tsx` (quick fix)
