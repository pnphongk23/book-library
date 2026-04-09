# Design: Feature 2 — Đọc sách Online (Refactor & Complete)

**Created**: 2026-04-09  
**Status**: Approved  
**Depends on**: Existing Feature 2 partial implementation

---

## Summary

Refactor và hoàn thiện Feature 2 (Đọc sách Online) theo spec `docs/specs/feature-2-doc-sach-online.md`. Codebase đã implement ~70% nhưng còn 6 gaps cần giải quyết.

---

## Gap Analysis

| # | Gap | FR | Severity |
|---|---|---|---|
| 1 | MarkdownRenderer thiếu XSS sanitize | FR-205 | 🔴 Security |
| 2 | PdfReader chỉ là iframe — thiếu zoom, page nav, error handling | FR-206 | 🟡 UX |
| 3 | Không có chapter prev/next navigation | FR-209 | 🟡 UX |
| 4 | Book Detail thiếu author bio, chapter lock icons | FR-204 | 🟢 Enhancement |
| 5 | Không có "Tiếp tục đọc" badge trên book detail | FR-208 | 🟢 Enhancement |
| 6 | Reading Progress DB constraint xác nhận | FR-208 | 🟢 Verification |

---

## Work Item 1: Markdown XSS Sanitize

**File**: `src/components/reader/MarkdownRenderer.tsx`  
**Package**: Add `rehype-sanitize`

**Change**: Add `rehype-sanitize` to the react-markdown rehype plugin chain. Configure allowlist to permit:
- Standard HTML: headings, paragraphs, lists, tables, blockquotes
- Code: `<pre>`, `<code>` with `class` attribute (for syntax highlighting)
- Media: `<img>` with `src`, `alt`, `width`, `height`
- Links: `<a>` with `href`, `target`, `rel`
- Blocked: `<script>`, `<style>`, `<iframe>`, event handlers (`onclick`, `onerror`, etc.)

**Plugin order**: `remarkGfm` → `rehypeHighlight` → `rehypeSanitize` (sanitize AFTER highlight to preserve highlight classes).

**Test**: Render markdown containing `<script>alert('xss')</script>` → verify script tag stripped from output DOM.

---

## Work Item 2: PDF Viewer Upgrade

**File**: Rewrite `src/components/reader/PdfReader.tsx`  
**Package**: Add `react-pdf`

**Architecture**:
```
PdfReader (container)
├── PdfToolbar (zoom controls + page indicator)
├── PdfDocument (react-pdf Document wrapper)
│   └── PdfPage (single page render, lazy)
├── PdfErrorState (error + retry button)
└── PdfLoadingState (skeleton/spinner)
```

**Features**:
- Page-by-page rendering with `<Document>` + `<Page>` from react-pdf
- Navigation: prev/next page buttons + current/total indicator
- Zoom: +/- buttons, min 50% max 200%, default fit-width
- Progressive loading: render current page, prefetch next page
- Error handling: catch `onLoadError` → show error message + retry button
- Loading: `onLoadProgress` → show progress indicator
- Mobile: responsive width, touch-friendly buttons, pinch-to-zoom via CSS

**Props interface**:
```typescript
type PdfReaderProps = {
  url: string;
  title?: string;
};
```

**Test**: 
- Render with valid PDF URL → verify page renders, navigation works
- Render with invalid URL → verify error state shown
- Check zoom controls update scale

---

## Work Item 3: Chapter Navigation (Prev/Next)

**New file**: `src/components/reader/ChapterNavigation.tsx`  
**Edit file**: `src/server/actions/chapters.actions.ts`  
**Edit file**: `src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx`

**New action**: `getAdjacentChapters(bookId: string, currentOrder: number)`
```typescript
type AdjacentChapters = {
  prev: { title: string; slug: string; is_premium: boolean; is_free_preview: boolean } | null;
  next: { title: string; slug: string; is_premium: boolean; is_free_preview: boolean } | null;
};
```

Query: 
- prev: `chapters WHERE book_id = ? AND chapter_order < ? AND is_published = true ORDER BY chapter_order DESC LIMIT 1`
- next: `chapters WHERE book_id = ? AND chapter_order > ? AND is_published = true ORDER BY chapter_order ASC LIMIT 1`

**Component logic**:
- If next exists → "Chương tiếp theo: [title]" button. If premium + not free preview → 🔒 icon
- If next is null → "Bạn đã đọc hết sách này!" message  
- If prev exists → "Chương trước: [title]" button
- Links go to `/read/[bookSlug]/[chapterSlug]`

**Integration**: ReaderPage fetches adjacent chapters → passes to ReaderRuntime → renders ChapterNavigation as footer.

**Test**:
- Chapter with next → show next button with correct title
- Last chapter → show completion message
- Premium next chapter → show lock icon

---

## Work Item 4: Book Detail Enhancements

**Edit file**: `src/app/(main)/books/[slug]/page.tsx`

**Changes**:
1. **Author bio**: Display `author_profiles.bio` below pen_name. Data already fetched by `getBookDetailBySlug`. Truncate to 200 chars with "Xem thêm" expansion.
2. **Chapter list icons**: Replace current Badge system with Lucide icons:
   - `Unlock` (green) for free preview chapters
   - `Lock` (amber) for premium chapters  
   - No icon for standard free chapters
3. **Empty chapters**: If no chapters → show "Sách chưa có nội dung" instead of "Chưa có chương khả dụng"

**Test**: 
- Book with author bio → verify bio renders
- Chapter list → verify correct icons per chapter type

---

## Work Item 5: "Tiếp tục đọc" Badge

**New file**: `src/components/books/ContinueReadingBadge.tsx`  
**Edit file**: `src/server/actions/reading-progress.actions.ts`  
**Edit file**: `src/app/(main)/books/[slug]/page.tsx`

**New action**: `getBookReadingProgress(bookId: string)`
```typescript
type BookProgress = {
  chapterTitle: string;
  chapterSlug: string;
  percent: number;
  last_read_at: string;
} | null;
```

Query: `reading_progress WHERE user_id = ? AND book_id = ? ORDER BY last_read_at DESC LIMIT 1` JOIN chapters for title/slug.

**Component**: Badge renders "Tiếp tục đọc: [chapter title] (X%)" with link to `/read/[bookSlug]/[chapterSlug]`. Only shown for logged-in users with progress.

**Integration**: BookDetailPage checks auth → if logged in, fetch progress → render badge above chapter list.

**Test**:
- User with progress → badge shows correct chapter and percent
- User without progress → no badge
- Guest → no badge

---

## Work Item 6: Reading Progress Constraint Verification

**Action**: Verify DB schema has `UNIQUE(user_id, book_id, chapter_id)` on `reading_progress` table. Keep current per-chapter tracking. No code change needed if constraint exists.

For the "continue reading" query, use `ORDER BY last_read_at DESC LIMIT 1` to find the most recent chapter.

---

## Tech Stack

- **Existing**: Next.js 16, React 19, Supabase, Tailwind CSS 4, react-markdown, rehype-highlight, remark-gfm, lucide-react
- **New packages**: `rehype-sanitize`, `react-pdf`

## Files Changed (Summary)

| Action | File |
|---|---|
| Edit | `src/components/reader/MarkdownRenderer.tsx` |
| Rewrite | `src/components/reader/PdfReader.tsx` |
| New | `src/components/reader/ChapterNavigation.tsx` |
| New | `src/components/books/ContinueReadingBadge.tsx` |
| Edit | `src/server/actions/chapters.actions.ts` |
| Edit | `src/server/actions/reading-progress.actions.ts` |
| Edit | `src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx` |
| Edit | `src/app/(main)/read/[bookSlug]/[chapterSlug]/reader-runtime.tsx` |
| Edit | `src/app/(main)/books/[slug]/page.tsx` |

## Testing Strategy (TDD)

Each work item follows RED → GREEN → REFACTOR:
1. Write failing test for the acceptance scenario
2. Implement minimal code to pass
3. Refactor for quality

Unit tests for: server actions (getAdjacentChapters, getBookReadingProgress), sanitize config.
Component tests for: ChapterNavigation, ContinueReadingBadge, PdfReader states.
