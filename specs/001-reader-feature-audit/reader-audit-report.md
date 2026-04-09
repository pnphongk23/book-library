# Reader Audit Report — 001-reader-feature-audit

## Scope
Đối chiếu yêu cầu reader trong `docs/01-yeu-cau-bai-toan.md` với trạng thái hiện tại.

Target FR: **FR-027, FR-028, FR-030, FR-031, FR-032, FR-033, FR-038**

## Kết quả phân loại

| FR | Trạng thái | Bằng chứng |
|---|---|---|
| FR-027 Đọc PDF online | **Đã đạt** | Reader render PDF tại [reader-runtime.tsx](src/app/(main)/read/[bookSlug]/[chapterSlug]/reader-runtime.tsx), dùng [PdfReader.tsx](src/components/reader/PdfReader.tsx) |
| FR-028 Đọc Markdown online | **Đã đạt** | Reader render Markdown tại [reader-runtime.tsx](src/app/(main)/read/[bookSlug]/[chapterSlug]/reader-runtime.tsx), dùng [MarkdownRenderer.tsx](src/components/reader/MarkdownRenderer.tsx) |
| FR-030 Mua chapter premium | **Đã đạt** | Checkout chapter + complete purchase ở [purchases.actions.ts](src/server/actions/purchases.actions.ts), paywall CTA ở [PremiumPaywall.tsx](src/components/premium/PremiumPaywall.tsx) |
| FR-031 Mua sách premium | **Đã đạt** | Checkout book + ownership check ở [purchases.actions.ts](src/server/actions/purchases.actions.ts) và [books/[slug]/page.tsx](src/app/(main)/books/[slug]/page.tsx) |
| FR-032 Thư viện đã mua | **Đã đạt** | Library/history route: [library/page.tsx](src/app/(main)/library/page.tsx), [library/history/page.tsx](src/app/(main)/library/history/page.tsx), data từ [purchases.actions.ts](src/server/actions/purchases.actions.ts) |
| FR-033 Lịch sử/tiến độ đọc | **Đạt một phần** | Có autosave + đọc progress ở [reader-runtime.tsx](src/app/(main)/read/[bookSlug]/[chapterSlug]/reader-runtime.tsx), [reading-progress.actions.ts](src/server/actions/reading-progress.actions.ts); **chưa có resume theo vị trí chi tiết (position) trong reader** |
| FR-038 Guest đọc chapter miễn phí | **Đã đạt** | Rule free preview trong [premium-access.ts](src/lib/premium-access.ts), gate tại [page.tsx](src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx) |

## Ghi chú kỹ thuật quan trọng

1. **Fix chapter list ổn định hơn**
   - `getBookDetailBySlug` đã tách 2 query (book + chapters) ở [books.actions.ts](src/server/actions/books.actions.ts) để tránh rủi ro relation embed trả thiếu chapter.

2. **Fix chapterOrder mặc định khi tạo chương mới**
   - Trang tạo chapter mới seed `nextChapterOrder` theo max hiện có tại [new/page.tsx](src/app/(admin)/admin/books/[bookId]/chapters/new/page.tsx).

## Kết luận

- **Đã đạt**: 6/7 FR mục tiêu.
- **Đạt một phần**: 1/7 (FR-033, thiếu resume position-level).
- **Chưa đạt**: 0/7.

Không còn mục “chưa rõ trạng thái” trong phạm vi audit này.