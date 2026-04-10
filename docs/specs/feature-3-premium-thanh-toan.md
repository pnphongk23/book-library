# Feature Specification: Premium & Thanh toán

**Feature**: Feature 3 — Premium & Payment  
**Created**: 2026-04-09  
**Status**: Draft  
**Priority**: P2 — Business Logic  
**Depends on**: Feature 1 (Quản lý Sách), Feature 2 (Đọc sách Online), Base Infrastructure (Auth)

---

## Bối cảnh

Đây là tính năng tạo business model hoàn chỉnh cho hệ thống — biến "thư viện miễn phí" thành "nền tảng nội dung số có doanh thu" giống Kindle/Wattpad thu nhỏ. Vòng đời: Author đặt chế độ premium cho sách → Reader gặp paywall khi truy cập chapter premium → Reader mua (mock payment) → Hệ thống mở khóa nội dung → Reader đọc thoải mái.

### Đơn giản hóa so với scope ban đầu
- ❌ **Bỏ CHAPTER_PREMIUM**: Chỉ giữ mua **cả sách** (BOOK_PREMIUM). Giảm 50% logic access control.
- ❌ **Bỏ payment gateway thực**: Dùng mock "1-click purchase" (nút Mua → COMPLETED ngay). Có thể thêm Stripe/VNPay sau.
- ❌ **Bỏ refund/dispute**: Không có chức năng hoàn tiền.
- ❌ **Bỏ transaction management phức tạp**: Không có trạng thái PENDING/FAILED, chỉ COMPLETED.

### Actors liên quan
- **Reader**: mua sách premium, xem thư viện đã mua, đọc nội dung đã mở khóa
- **Guest**: gặp paywall → được chuyển hướng đến đăng nhập trước khi mua
- **Author**: thiết lập premium_mode và giá cho sách (thuộc Feature 1, nhưng liên quan)

### Phụ thuộc
- **Feature 1**: Author phải tạo sách với premium_mode = PREMIUM và book_price_cents trước
- **Feature 2**: FR-207 (access control) gọi logic kiểm tra purchase của Feature 3
- **Base Infrastructure**: Auth để xác định user_id khi tạo Purchase

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Reader gặp paywall khi truy cập nội dung premium (Priority: P1)

Reader đang duyệt sách, click vào chapter premium chưa mua. Thay vì nội dung, hệ thống hiển thị trang paywall hấp dẫn với thông tin sách, giá, và nút "Mua ngay".

**Why this priority**: Paywall là điểm chuyển đổi chính — nơi Reader quyết định có mua hay không. UI phải rõ ràng và hấp dẫn.

**Independent Test**: Đăng nhập Reader → mở sách premium → click chapter có is_premium = true → thấy paywall thay vì nội dung.

**Acceptance Scenarios**:

1. **Given** sách có premium_mode = PREMIUM, Reader chưa có Purchase, **When** Reader click vào chapter có is_premium = true và is_free_preview = false, **Then** hiển thị trang paywall gồm: cover sách, title, description ngắn, giá (book_price_cents formatted), nút "Mua ngay" nổi bật.
2. **Given** paywall hiển thị, **When** sách có chapter is_free_preview = true, **Then** paywall hiển thị note: "Bạn có thể đọc thử [N] chương miễn phí trước khi mua" với link đến chapter free.
3. **Given** sách premium, **When** Reader đã có Purchase (status = COMPLETED), **Then** KHÔNG hiển thị paywall, cho đọc trực tiếp (xử lý ở Feature 2 FR-207).
4. **Given** sách có premium_mode = FREE, **When** bất kỳ user nào truy cập bất kỳ chapter, **Then** KHÔNG bao giờ hiển thị paywall.

---

### User Story 2 — Reader mua sách premium (mock payment) (Priority: P1)

Reader quyết định mua, bấm nút "Mua ngay". Hệ thống mô phỏng thanh toán thành công ngay lập tức (1-click), tạo Purchase record, và mở khóa toàn bộ chapter premium.

**Why this priority**: Đây là core business transaction. Không có purchase flow = không có monetization.

**Independent Test**: Trên paywall → bấm "Mua ngay" → thấy thông báo thành công → chuyển sang chapter → đọc nội dung premium bình thường.

**Acceptance Scenarios**:

1. **Given** paywall hiển thị cho Reader, **When** Reader bấm "Mua ngay", **Then** hệ thống tạo Purchase record: user_id, book_id, amount_cents = book_price_cents, status = COMPLETED, currency = "VND", created_at = now().
2. **Given** Purchase được tạo thành công, **When** hệ thống phản hồi, **Then** hiển thị thông báo "Mua thành công! Bạn đã mở khóa toàn bộ nội dung sách [title]." + nút "Bắt đầu đọc".
3. **Given** Reader bấm "Bắt đầu đọc" sau khi mua, **When** redirect, **Then** chuyển đến chapter premium đầu tiên (hoặc chapter vừa cố truy cập) và hiển thị nội dung đầy đủ.
4. **Given** Reader đã có Purchase cho sách, **When** Reader bấm "Mua ngay" lần nữa (edge case), **Then** hệ thống KHÔNG tạo Purchase trùng, hiển thị thông báo "Bạn đã mua sách này rồi" + link đọc.
5. **Given** lỗi hệ thống khi tạo Purchase (database error, network), **When** xảy ra lỗi, **Then** hiển thị thông báo "Có lỗi xảy ra. Vui lòng thử lại." + nút retry. KHÔNG tạo Purchase partial.

---

### User Story 3 — Guest gặp paywall và được chuyển hướng đăng nhập (Priority: P1)

Guest (chưa đăng nhập) duyệt sách premium, click chapter premium. Thấy paywall nhưng nút "Mua ngay" chuyển thành "Đăng nhập để mua". Click → chuyển đến trang đăng nhập → sau đăng nhập → quay lại paywall.

**Why this priority**: Đảm bảo Guest không bị stuck, biết cần đăng nhập trước. UX mượt mà từ Guest → Reader → Purchase.

**Independent Test**: Mở sách premium khi chưa đăng nhập → thấy paywall → bấm "Đăng nhập để mua" → đăng nhập → quay lại trang sách.

**Acceptance Scenarios**:

1. **Given** Guest truy cập chapter premium, **When** paywall hiển thị, **Then** nút chính đổi thành "Đăng nhập để mua" (thay vì "Mua ngay").
2. **Given** Guest bấm "Đăng nhập để mua", **When** redirect, **Then** chuyển đến trang đăng nhập với query parameter `redirect=/books/[slug]/chapters/[chapter-slug]`.
3. **Given** Guest đăng nhập thành công, **When** hệ thống kiểm tra redirect parameter, **Then** chuyển Reader quay lại trang chapter (giờ hiển thị paywall với nút "Mua ngay" bình thường).

---

### User Story 4 — Reader xem thư viện đã mua (Priority: P2)

Reader muốn xem lại tất cả sách đã mua. Trang "Thư viện của tôi" hiển thị danh sách sách đã mua với link tiếp tục đọc.

**Why this priority**: P2 vì Reader có thể tìm lại sách đã mua bằng cách browse/search thông thường. Nhưng trang "Thư viện" cải thiện UX đáng kể cho heavy readers.

**Independent Test**: Mua 2 sách → vào trang "Thư viện của tôi" → thấy 2 sách → click → đọc.

**Acceptance Scenarios**:

1. **Given** Reader đã mua ≥1 sách, **When** Reader truy cập trang "Thư viện của tôi" (/library), **Then** hiển thị danh sách sách đã mua: cover, title, tác giả, ngày mua, nút "Tiếp tục đọc".
2. **Given** Reader có reading_progress cho sách đã mua, **When** hiển thị danh sách, **Then** mỗi sách hiện badge: "Đang đọc: [Tên chương] ([percent]%)" (kết hợp với Feature 2 reading_progress).
3. **Given** Reader chưa mua sách nào, **When** Reader truy cập /library, **Then** hiển thị empty state: "Bạn chưa mua sách nào" + nút "Khám phá sách" link đến trang browse.
4. **Given** Reader có >12 sách đã mua, **When** hiển thị, **Then** phân trang (12 sách/trang).

---

### User Story 5 — Access control tích hợp giữa Feature 2 & 3 (Priority: P1)

Logic kiểm tra quyền truy cập cần hoạt động chính xác tại điểm giao giữa Feature 2 (đọc sách) và Feature 3 (mua sách). Quy tắc rõ ràng, không có lỗ hổng.

**Why this priority**: Lỗi access control = nội dung premium bị truy cập miễn phí (mất doanh thu) hoặc nội dung free bị chặn (mất user).

**Independent Test**: Test ma trận: [FREE book / PREMIUM book] × [free chapter / premium chapter] × [Guest / Reader chưa mua / Reader đã mua].

**Acceptance Scenarios**:

1. **Given** sách FREE + bất kỳ chapter, **When** bất kỳ user, **Then** cho đọc (tất cả free).
2. **Given** sách PREMIUM + chapter is_free_preview = true, **When** bất kỳ user, **Then** cho đọc (free preview).
3. **Given** sách PREMIUM + chapter is_premium = true, Reader chưa mua, **When** Reader truy cập, **Then** paywall.
4. **Given** sách PREMIUM + chapter is_premium = true, Reader đã mua (Purchase COMPLETED), **When** Reader truy cập, **Then** cho đọc.
5. **Given** sách PREMIUM + chapter is_premium = true, Guest, **When** Guest truy cập, **Then** paywall với nút "Đăng nhập để mua".

---

### Edge Cases

- **Reader mua sách 2 lần**: Check `purchases` trước khi INSERT. Nếu đã có Purchase COMPLETED cho (user_id, book_id), trả về purchase cũ thay vì tạo mới.
- **Author thay đổi premium_mode từ PREMIUM → FREE sau khi có purchase**: Mọi chapter trở thành free. Purchase cũ vẫn tồn tại trong database nhưng không ảnh hưởng UX.
- **Author thay đổi giá sau khi có purchase**: Purchase cũ giữ nguyên amount_cents tại thời điểm mua. Giá mới chỉ áp dụng cho purchase mới.
- **Sách bị hủy xuất bản sau khi Reader đã mua**: Reader vẫn có thể đọc nội dung đã mua (Purchase vẫn valid). Sách không hiển thị trên browse nhưng truy cập trực tiếp vẫn được.
- **Database error khi tạo Purchase**: Dùng database transaction để đảm bảo atomicity. Nếu lỗi, rollback và hiển thị thông báo lỗi.
- **Concurrent purchase (2 tab bấm Mua cùng lúc)**: UNIQUE constraint (user_id, book_id) ngăn duplicate. Tab thứ 2 nhận lỗi "Đã mua" thay vì tạo purchase lỗi.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-301**: Khi Reader truy cập chapter premium (is_premium = true, is_free_preview = false) của sách PREMIUM mà chưa có Purchase COMPLETED, hệ thống PHẢI hiển thị trang paywall với: cover, title, description, giá, nút "Mua ngay".
- **FR-302**: Reader PHẢI có thể mua sách premium thông qua mock payment: click "Mua ngay" → hệ thống tạo Purchase (status = COMPLETED) ngay lập tức → hiển thị thông báo thành công.
- **FR-303**: Sau khi Purchase tạo thành công, hệ thống PHẢI mở khóa toàn bộ chapter premium của sách đó cho Reader. Kiểm tra lại quyền truy cập PHẢI trả về "cho đọc" cho mọi chapter.
- **FR-304**: Reader PHẢI có thể xem danh sách sách đã mua tại trang "Thư viện của tôi" (/library) với: cover, title, tác giả, ngày mua, reading progress (nếu có), nút "Tiếp tục đọc".
- **FR-305**: Guest truy cập paywall PHẢI thấy nút "Đăng nhập để mua" thay vì "Mua ngay". Click → redirect đến trang đăng nhập với redirect parameter quay lại trang sách.
- **FR-306**: Hệ thống PHẢI ngăn mua trùng bằng UNIQUE constraint (user_id, book_id) trên bảng purchases. Nếu Reader đã có Purchase COMPLETED, hiển thị "Bạn đã mua sách này rồi".

### Non-Functional Requirements

- **NFR-301**: Purchase creation PHẢI hoàn thành trong ≤1 giây (mock payment, không external API call).
- **NFR-302**: Access control check (kiểm tra Purchase tồn tại) PHẢI phản hồi trong ≤200ms.
- **NFR-303**: Bảng purchases PHẢI có UNIQUE constraint (user_id, book_id) để ngăn duplicate ở tầng database.
- **NFR-304**: Purchase creation PHẢI atomic (dùng database transaction nếu cần nhiều writes).
- **NFR-305**: Trang /library PHẢI load trong ≤2 giây cho Reader có ≤50 sách đã mua.

### Key Entities

- **Purchase**: id (UUID PK), user_id (FK → profiles), book_id (FK → books), amount_cents (INTEGER), status (TEXT — chỉ "COMPLETED" trong scope hiện tại), currency (TEXT — "VND"), created_at (TIMESTAMPTZ).
  - **Constraints**: UNIQUE (user_id, book_id) — 1 user chỉ mua 1 sách 1 lần.
  - **Index**: (user_id) để query nhanh thư viện đã mua. (user_id, book_id) để check access control nhanh.

### Quan hệ

- Purchase → profiles (N-1): nhiều purchase cho 1 user
- Purchase → books (N-1): nhiều purchase cho 1 sách (từ nhiều user)
- Purchase KHÔNG liên kết trực tiếp với chapters (mua cả sách, không mua chapter)

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-301**: Reader có thể hoàn tất flow: gặp paywall → bấm "Mua ngay" → đọc chapter premium trong ≤30 giây.
- **SC-302**: Guest có thể hoàn tất flow: gặp paywall → đăng nhập → quay lại paywall → mua → đọc trong ≤3 phút.
- **SC-303**: Access control test matrix (6 combinations: FREE/PREMIUM × free/premium chapter × Guest/Reader/Purchased) PHẢI pass 100%.
- **SC-304**: Trang "Thư viện của tôi" hiển thị đúng danh sách ≤20 sách đã mua với reading progress trong ≤2 giây.
- **SC-305**: Duplicate purchase attempt (bấm 2 lần nhanh) KHÔNG tạo 2 records — UNIQUE constraint hoạt động.
- **SC-306**: Demo flow ấn tượng trước giảng viên: duyệt sách → gặp paywall → mua → nội dung mở ra — hoàn thành trong 1 phút.

---

## Các yêu cầu bị loại bỏ (so với 01-yeu-cau-bai-toan.md)

> Dưới đây là các FR gốc thuộc domain "Thanh toán & Premium" đã bị **bỏ hoặc đơn giản hóa** khi thu gọn scope.

### Bỏ hoàn toàn

| FR gốc | Tên | Lý do bỏ |
|---|---|---|
| FR-030 | Mua chapter premium (thanh toán mở khóa từng chapter) | Bỏ chế độ CHAPTER_PREMIUM hoàn toàn. Chỉ giữ mua cả sách (BOOK_PREMIUM). Mua từng chapter tăng gấp đôi logic: purchase cần target_type + chapter_id, access control phải check từng chapter riêng lẻ, paywall cần 2 UI variant (mua chapter vs mua sách). Effort quá lớn so với demo impact. |

### Đơn giản hóa

| FR gốc | Tên | Thay đổi |
|---|---|---|
| FR-031 | Mua sách premium (thanh toán qua cổng thanh toán) | Giữ nhưng đơn giản thành **mock payment**. FR gốc yêu cầu "thanh toán qua cổng" — scope mới dùng 1-click purchase (bấm → COMPLETED ngay). Không tích hợp Stripe/VNPay. Lý do: payment gateway cần API key, webhook, sandbox env — quá phức tạp cho bài tập nhóm. |
| FR-032 | Xem thư viện đã mua (quản lý sách/chapter đã thanh toán) | Giữ nhưng bỏ phần "quản lý chapter đã mua". Vì không có CHAPTER_PREMIUM, thư viện chỉ hiển thị danh sách sách đã mua (không cần phân biệt chapter nào đã mua). |

### Scope bị thu hẹp

| Khía cạnh | Scope gốc | Scope mới | Lý do |
|---|---|---|---|
| Premium modes | 3 chế độ: FREE, BOOK_PREMIUM, CHAPTER_PREMIUM | 2 chế độ: FREE, PREMIUM (mua cả sách) | CHAPTER_PREMIUM cần: target_type field, chapter-level purchase, UI mua từng chapter, access control per-chapter. Bỏ giảm ~50% logic purchase + access control. |
| Payment flow | Full flow: PENDING → redirect cổng thanh toán → callback → COMPLETED/FAILED | Mock: click "Mua ngay" → COMPLETED ngay lập tức | Payment gateway thực cần: Stripe/VNPay integration, webhook endpoint, idempotency, retry logic, sandbox testing. Quá phức tạp cho 10-16 tuần. Mock vẫn demo được business model hoàn chỉnh. |
| Purchase statuses | 3 trạng thái: PENDING, COMPLETED, FAILED | 1 trạng thái: COMPLETED only | Bỏ PENDING/FAILED vì mock payment luôn thành công. Không cần retry UI, không cần background job xử lý timeout. |
| Refund/Dispute | Hoàn tiền, xử lý tranh chấp | Không có | Refund cần reverse logic phức tạp: revoke access, update purchase status, notify user. Hoàn toàn ngoài scope bài tập nhóm. |
| Transaction management (Admin) | Admin xem, quản lý giao dịch, xử lý tranh chấp | Không có trang quản lý giao dịch riêng | Admin chỉ quản lý sách/user/category (Feature 1). Giao dịch purchase không cần admin UI vì mock payment luôn thành công. |
| Purchase target | Mua sách HOẶC mua chapter | Chỉ mua sách | Bỏ field target_type và chapter_id khỏi bảng purchases. Đơn giản schema và logic. |
