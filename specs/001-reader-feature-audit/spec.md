# Feature Specification: Reader Experience Audit & Completion

**Feature Branch**: `[001-reader-feature-audit]`
**Created**: 2026-03-19
**Status**: Draft
**Input**: User description: "tính năng đọc sách tôi thấy chưa làm gì cả => Chỉ có placeholder mà thôi. => Chỗ này cần scan, check lại kỹ lưỡng lại những gì đã làm theo yêu cầu bài toán @docs/01-yeu-cau-bai-toan.md . /feature-dev:feature-dev giúp tôi lên spec kỹ lưỡng parallel nhé"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Đọc chương online thực sự, không còn placeholder (Priority: P1)

Là Reader/Guest, tôi có thể mở chương từ trang chi tiết sách và đọc được nội dung đầy đủ theo đúng định dạng của chương (Markdown hoặc PDF), thay vì chỉ thấy trang placeholder.

**Why this priority**: Đây là giá trị cốt lõi của hệ thống e-book, bám trực tiếp FR-027 và FR-028 trong tài liệu yêu cầu.

**Independent Test**: Có thể kiểm thử độc lập bằng cách mở 1 chương Markdown và 1 chương PDF đã publish, xác nhận nội dung hiển thị đầy đủ và đọc được.

**Acceptance Scenarios**:

1. **Given** chương đã publish có `content_markdown`, **When** người dùng mở trang đọc chương, **Then** nội dung Markdown được render đầy đủ và dễ đọc.
2. **Given** chương đã publish có `pdf_file_url`, **When** người dùng mở trang đọc chương, **Then** tài liệu PDF hiển thị trực tuyến và có tùy chọn mở/tải file.
3. **Given** chương đã publish nhưng không có nội dung hợp lệ, **When** người dùng mở trang đọc, **Then** hệ thống hiển thị trạng thái “nội dung đang cập nhật” thay vì lỗi vỡ trang.

---

### User Story 2 - Kiểm soát quyền đọc free/premium đúng nghiệp vụ (Priority: P1)

Là Guest/Reader, tôi chỉ đọc được nội dung theo đúng quyền truy cập: chương free preview, sách miễn phí, hoặc nội dung đã mua; nếu chưa đủ quyền thì thấy paywall rõ ràng.

**Why this priority**: Bám FR-030, FR-031, FR-032, FR-038 và bảo vệ mô hình premium của hệ thống.

**Independent Test**: Có thể kiểm thử độc lập với 4 tài khoản/tình huống: guest, reader chưa mua, reader mua chapter, reader mua cả book.

**Acceptance Scenarios**:

1. **Given** chapter được đánh dấu free preview, **When** guest mở trang đọc, **Then** guest đọc được mà không cần đăng nhập.
2. **Given** chapter/sách là premium và người dùng chưa mua, **When** mở trang đọc, **Then** nội dung bị chặn và paywall hiển thị lý do + CTA mua.
3. **Given** người dùng đã mua chapter hoặc cả sách, **When** mở trang đọc chương premium, **Then** nội dung mở khóa ngay.

---

### User Story 3 - Lưu tiến độ đọc và tiếp tục đọc (Priority: P2)

Là Reader đã đăng nhập, tôi có thể lưu tiến độ đọc chương để xem lại trong thư viện/lịch sử và tiếp tục đọc sau đó.

**Why this priority**: Bám FR-033 và hỗ trợ trải nghiệm sử dụng thực tế dài hạn.

**Independent Test**: Có thể kiểm thử độc lập bằng cách đọc 1 chương, lưu tiến độ, vào Library/History rồi quay lại chương.

**Acceptance Scenarios**:

1. **Given** reader đang đọc chương và bấm lưu tiến độ, **When** thao tác thành công, **Then** tiến độ đọc được ghi nhận trong lịch sử đọc.
2. **Given** reader có lịch sử đọc, **When** mở Library/History, **Then** thấy chương gần nhất và phần trăm tiến độ tương ứng.
3. **Given** reader quay lại chương từ lịch sử, **When** mở lại trang đọc, **Then** có thể tiếp tục từ trạng thái đã lưu trước đó.

---

### User Story 4 - Trạng thái tải/lỗi rõ ràng cho luồng đọc (Priority: P3)

Là người dùng, tôi nhận được trạng thái loading/error rõ ràng khi mở chương để không bị cảm giác “trang trống/placeholder”.

**Why this priority**: Giảm bỏ dở và tăng độ tin cậy theo NFR usability/reliability.

**Independent Test**: Có thể kiểm thử độc lập bằng cách mô phỏng lỗi truy cập dữ liệu/chương không tồn tại.

**Acceptance Scenarios**:

1. **Given** dữ liệu chương đang tải, **When** user vào trang đọc, **Then** hiển thị skeleton/loading state nhất quán.
2. **Given** lỗi tải dữ liệu xảy ra, **When** user ở trang đọc, **Then** hiển thị error state với hành động thử lại và quay về danh sách sách.

---

### Edge Cases

- Chương premium nhưng `is_free_preview = true` phải luôn ưu tiên đọc miễn phí.
- Sách miễn phí nhưng chương bị đánh dấu premium phải áp dụng đúng chính sách truy cập theo chapter.
- Link chương đúng slug nhưng chapter chưa publish phải trả về not found, không rò rỉ nội dung.
- Chương có cả Markdown và PDF phải có quy tắc hiển thị nhất quán (ưu tiên một định dạng duy nhất theo đặc tả sản phẩm).
- Người dùng đăng nhập bị mất phiên giữa lúc đọc phải được chuyển sang trạng thái không đủ quyền một cách rõ ràng.
- Lưu tiến độ nhiều lần liên tiếp cho cùng chương không tạo dữ liệu trùng.

## Requirements *(mandatory)*

### Functional Requirements

#### A. Audit & Coverage Requirements

- **FR-001**: Hệ thống MUST có báo cáo đối chiếu trạng thái thực tế của Reader module với các yêu cầu trong `docs/01-yeu-cau-bai-toan.md`, tối thiểu gồm FR-027, FR-028, FR-030, FR-031, FR-032, FR-033, FR-038.
- **FR-002**: Báo cáo đối chiếu MUST phân loại rõ cho từng yêu cầu: `Đã đạt`, `Đạt một phần`, hoặc `Chưa đạt`, kèm bằng chứng đường dẫn màn hình/chức năng tương ứng.

#### B. Reader Runtime Requirements

- **FR-003**: Người dùng MUST có thể đọc online nội dung Markdown của chương đã xuất bản.
- **FR-004**: Người dùng MUST có thể đọc online nội dung PDF của chương đã xuất bản.
- **FR-005**: Hệ thống MUST chặn truy cập nội dung premium khi người dùng chưa đủ quyền và hiển thị paywall có thể hành động được.
- **FR-006**: Hệ thống MUST mở khóa đọc premium khi người dùng đã mua chapter hoặc đã mua toàn bộ sách.
- **FR-007**: Guest MUST đọc được chapter miễn phí/free preview mà không cần đăng nhập.
- **FR-008**: Reader đã đăng nhập MUST lưu được tiến độ đọc cho chapter đang đọc.
- **FR-009**: Reader MUST xem được dữ liệu tiến độ/lịch sử đọc trong thư viện cá nhân.
- **FR-010**: Khi chương không có dữ liệu nội dung hợp lệ, hệ thống MUST hiển thị trạng thái thay thế rõ ràng thay vì placeholder chung chung.
- **FR-011**: Trang đọc MUST có trạng thái loading và error rõ ràng để người dùng biết hệ thống đang xử lý hay gặp lỗi.

#### C. Consistency Requirements

- **FR-012**: Điều hướng từ trang chi tiết sách sang trang đọc MUST hoạt động cho tất cả chapter đã publish.
- **FR-013**: Quy tắc quyền truy cập chapter free/premium MUST nhất quán giữa trang chi tiết sách, trang đọc và thư viện.
- **FR-014**: Mỗi chapter chỉ hiển thị một kiểu nội dung chính trong một lần đọc để tránh trải nghiệm không nhất quán.

### Non-Functional Requirements

- **NFR-001**: Người dùng phải nhận phản hồi hiển thị ban đầu khi vào trang đọc trong ngưỡng chấp nhận được của ứng dụng web (có loading state rõ ràng, không “trắng trang”).
- **NFR-002**: UI đọc sách phải giữ tính nhất quán dark theme với các trang chính của hệ thống.
- **NFR-003**: Luồng chặn truy cập premium phải thể hiện lý do rõ ràng, tránh gây hiểu nhầm “lỗi hệ thống”.
- **NFR-004**: Trải nghiệm đọc phải usable trên desktop/tablet/mobile theo yêu cầu responsive của hệ thống.

### Key Entities *(include if feature involves data)*

- **ChapterContent**: Đại diện nội dung thực tế của chương dùng để đọc, gồm thông tin publish status, quyền premium/free preview, và nguồn nội dung (Markdown/PDF).
- **AccessDecision**: Kết quả đánh giá quyền đọc của một user với một chapter, gồm trạng thái cho phép/chặn và lý do.
- **ReadingProgress**: Dữ liệu theo dõi tiến độ đọc theo user-book-chapter, gồm phần trăm và thời điểm đọc gần nhất.
- **Purchase Entitlement**: Trạng thái sở hữu chapter/book đã thanh toán làm căn cứ mở khóa nội dung premium.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% chapter đã publish và có nội dung hợp lệ đều mở được trang đọc thực tế (Markdown hoặc PDF), không hiển thị placeholder chung.
- **SC-002**: 100% tình huống quyền đọc chính (guest free preview, reader chưa mua, reader mua chapter, reader mua book) cho kết quả đúng theo đặc tả premium.
- **SC-003**: Reader đăng nhập có thể lưu tiến độ và thấy lại tiến độ trong thư viện/lịch sử ở ít nhất 1 luồng end-to-end hoàn chỉnh.
- **SC-004**: Báo cáo audit Reader module có coverage đầy đủ các FR mục tiêu và không còn mục “chưa rõ trạng thái”.
- **SC-005**: Trong UAT nội bộ, người kiểm thử có thể hoàn thành luồng “chọn sách → mở chương → đọc → lưu tiến độ → mở lại từ lịch sử” mà không cần workaround thủ công.

## Current-State Audit Snapshot (from code scan 2026-03-19)

### Đã có

- Trang đọc động theo route sách/chương và phân nhánh render Markdown/PDF.
- Có chặn quyền đọc premium và hiển thị paywall.
- Có nút lưu tiến độ đọc cho user đăng nhập.
- Có trạng thái loading và error cho trang đọc.

### Đạt một phần

- Tiến độ đọc đang ghi nhận theo hành động lưu thủ công, chưa thể hiện rõ hành vi “tiếp tục tại vị trí gần nhất” trong màn đọc.
- Thanh tiến độ trên header trang đọc chưa phản ánh tiến độ thực tế đã lưu.

### Cần hoàn thiện theo spec

- Chuẩn hóa định nghĩa “không còn placeholder” bằng bộ tiêu chí nghiệm thu cụ thể cho từng định dạng.
- Chuẩn hóa quy tắc khi chapter có đồng thời Markdown + PDF để tránh khác biệt trải nghiệm.
- Bổ sung kiểm thử chấp nhận bao phủ toàn bộ ma trận quyền truy cập và tiến độ đọc.
