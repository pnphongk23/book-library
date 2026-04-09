# Implementation Plan: Reader Experience Audit & Completion

**Branch**: `[001-reader-feature-audit]` | **Date**: 2026-03-20 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-reader-feature-audit/spec.md`

## Summary

Hoàn thiện Reader module theo spec với 2 phần:
1) **Reader runtime**: đọc thật Markdown/PDF, ưu tiên PDF, entitlement/paywall đúng nghiệp vụ, auto-save tiến độ.
2) **Audit & coverage**: đối chiếu FR/SC mục tiêu trong `docs/01-yeu-cau-bai-toan.md` (FR-027, FR-028, FR-030, FR-031, FR-032, FR-033, FR-038) và chốt checklist nghiệm thu.

Ngoài ra, sửa điểm dữ liệu/chức năng liên quan chapter để tránh trải nghiệm "mỗi book chỉ có 1 chương" do luồng tạo chương mới đang luôn default `chapterOrder = 1`.

## Technical Context

**Language/Version**: TypeScript, Next.js App Router (React 19)
**Primary Dependencies**: next, react, @supabase/supabase-js, @supabase/ssr
**Storage**: Supabase PostgreSQL (`books`, `chapters`, `purchases`, `reading_progress`)
**Testing**: lint + build + manual smoke (repo hiện chưa có test runner tự động)
**Target Platform**: Web (desktop/tablet/mobile)
**Project Type**: Single Next.js web app
**Performance Goals**: Reader không gây network calls quá dày trong khi đọc; không phá trải nghiệm trang sách
**Constraints**:
- Giữ kiến trúc action-centric hiện có
- Không mở rộng sang refactor PDF.js lớn trong scope này
- Chỉ thay đổi trực tiếp các file liên quan reader/audit/chapter creation flow
**Scale/Scope**:
- Reader route: `/read/[bookSlug]/[chapterSlug]`
- Book detail chapters listing
- Admin chapter creation default ordering
- Progress persistence + library/history compatibility

## Constitution Check

- Bám spec `001-reader-feature-audit/spec.md` (FR-001..FR-014, SC-001..SC-005)
- Không mở rộng ngoài scope user đã chốt (PDF-first, autosave, bỏ nút save thủ công)
- Mọi thay đổi phải qua quality gates (`lint`, `build`) trước khi chốt

## Project Structure

### Documentation (this feature)

```text
specs/001-reader-feature-audit/
├── spec.md
├── plan.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── app/(main)/books/[slug]/
├── app/(main)/read/[bookSlug]/[chapterSlug]/
├── app/(admin)/admin/books/[bookId]/chapters/new/
├── components/reader/
├── components/admin/
├── server/actions/
└── types/
```

**Structure Decision**: Giữ cấu trúc hiện có; thêm runtime client component cho reader và chỉnh server actions tối thiểu.

## Spec Coverage Mapping

### A. Audit & Coverage Requirements
- **FR-001/FR-002**: Plan bao gồm audit matrix FR mục tiêu + bằng chứng theo route/action/file.

### B. Reader Runtime Requirements
- **FR-003/FR-004**: Reader render Markdown/PDF thật (không placeholder).
- **FR-005/FR-006/FR-007**: Entitlement check + paywall + free preview xử lý rõ ràng.
- **FR-008/FR-009**: Auto-save tiến độ và phản ánh qua library/history.
- **FR-010/FR-011**: Fallback nội dung rỗng + loading/error states giữ rõ ràng.

### C. Consistency Requirements
- **FR-012**: Điều hướng từ book detail sang chapter reader đúng cho chapter published.
- **FR-013**: Rule truy cập nhất quán giữa detail/reader/library.
- **FR-014**: Quy tắc hiển thị 1 định dạng chính/lần đọc: PDF > Markdown > fallback.

## Success Criteria Mapping

- **SC-001**: Chapter publish có content mở được reader thực tế (Markdown hoặc PDF).
- **SC-002**: 4 tình huống entitlement (guest preview, chưa mua, mua chapter, mua book) đúng.
- **SC-003**: Đọc -> auto-save -> library/history phản ánh đúng tiến độ.
- **SC-004**: Audit report có trạng thái rõ covered/partial/missing cho FR mục tiêu.
- **SC-005**: UAT nội bộ hoàn tất luồng chọn sách -> đọc -> lưu -> mở lại từ lịch sử.

## Design Decisions

1. **Content precedence**: PDF > Markdown > fallback “Nội dung chương đang được cập nhật”.
2. **Auto-save policy**:
   - Markdown: progress theo scroll ratio trang.
   - PDF (iframe): coarse progress theo session active + interaction (không giả lập vô điều kiện).
   - Debounce gửi server và ngưỡng delta tối thiểu.
3. **Topbar progress**:
   - Seed từ server theo `(user_id, book_id, chapter_id)`.
   - Cập nhật live ở client runtime.
4. **Progress persistence**:
   - Vẫn dùng `reading_progress` + `upsert` key `(user_id, book_id, chapter_id)`.
   - Tránh tạo bản ghi trùng; cập nhật `last_read_at` ổn định.
5. **Admin chapter creation default**:
   - New chapter page seed `chapterOrder` theo max chapter_order + 1 thay vì cố định 1.

## Risks & Mitigations

- **Rủi ro DB write dày**: dùng debounce + delta threshold + conditional revalidate.
- **Rủi ro PDF progress kém chính xác do iframe**: chỉ ghi coarse progress khi active/interacted, tránh tăng ảo.
- **Rủi ro unique conflict chapter_order**: seed default chapterOrder từ dữ liệu thật để giảm lỗi tạo chương.
- **Rủi ro lệch plan/spec**: bổ sung spec coverage mapping trực tiếp trong plan.

## Validation Strategy

1. **Static gate**
   - `npm run lint`
   - `npm run build`
2. **Manual smoke matrix**
   - Reader content: markdown/pdf/fallback
   - Entitlement: 4 tình huống chính
   - Progress: initial seed, autosave, reflected in library/history
   - Chapter creation: thêm nhiều chapter liên tiếp cho cùng book, đảm bảo order không kẹt ở 1
3. **Spec alignment check**
   - Tick FR/SC coverage theo mapping ở trên trước khi chốt.

## Implementation Output

- Reader page dùng runtime client orchestration.
- Bỏ nút lưu thủ công, dùng auto-save.
- Topbar hiển thị tiến độ thực.
- Plan bám sát spec (có FR/SC mapping rõ ràng).
- Chapter creation default order không còn cố định 1.
