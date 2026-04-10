# Feature Specification: Đọc sách Online

**Feature**: Feature 2 — Online Reading Experience  
**Created**: 2026-04-09  
**Status**: Draft  
**Priority**: P1 — Differentiator  
**Depends on**: Feature 1 (Quản lý Nội dung Sách), Base Infrastructure (Auth & RBAC)

---

## Bối cảnh

Đây là tính năng differentiator — biến "catalog sách" thành "thư viện e-book thực thụ". Feature này tạo trải nghiệm đọc sách trực tuyến hoàn chỉnh: duyệt sách → tìm kiếm → xem chi tiết → đọc chapter (PDF/Markdown) → lưu tiến độ. Nếu bỏ feature này, project chỉ là trang quản lý sách bình thường.

### Actors liên quan
- **Guest**: duyệt sách công khai, xem chi tiết, đọc chapter miễn phí (free preview)
- **Reader**: tất cả quyền Guest + lưu tiến độ đọc, tiếp tục đọc, đọc chapter đã mua

### Phụ thuộc
- **Feature 1**: Sách và chapter phải tồn tại trong hệ thống trước khi có thể đọc
- **Feature 3**: Access control cho chapter premium (paywall) — Feature 2 kiểm tra quyền truy cập, Feature 3 xử lý mua/unlock
- **Base Infrastructure**: Auth để xác định Reader vs Guest cho reading progress

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Guest duyệt danh sách sách (Priority: P1)

Khách truy cập trang chủ, nhìn thấy danh sách sách đã xuất bản với ảnh bìa, tiêu đề, tác giả. Khách có thể lọc theo danh mục hoặc tìm kiếm theo từ khóa.

**Why this priority**: Đây là điểm tiếp xúc đầu tiên. Nếu trang chủ trống hoặc không hấp dẫn, người dùng rời đi ngay.

**Independent Test**: Truy cập trang chủ → thấy grid sách → click filter danh mục "Khoa học" → thấy sách thuộc danh mục → nhập từ khóa "lập trình" → thấy kết quả.

**Acceptance Scenarios**:

1. **Given** trang chủ, **When** Guest truy cập, **Then** hiển thị danh sách sách đã xuất bản (is_published = true) dạng grid/card với cover, title, tên tác giả (pen_name). Sách draft (is_published = false) KHÔNG hiển thị.
2. **Given** hệ thống có >12 sách, **When** Guest truy cập trang browse, **Then** hiển thị phân trang (12 sách/trang) với nút Previous/Next.
3. **Given** trang browse, **When** Guest chọn filter danh mục từ dropdown/sidebar, **Then** chỉ hiển thị sách thuộc danh mục đã chọn. URL cập nhật query parameter (?category=slug).
4. **Given** trang browse, **When** Guest nhập từ khóa vào ô tìm kiếm, **Then** hiển thị sách có title hoặc description chứa từ khóa (case-insensitive). Kết quả có phân trang.
5. **Given** tìm kiếm không có kết quả, **When** Guest submit, **Then** hiển thị thông báo "Không tìm thấy sách phù hợp" với gợi ý xóa bộ lọc.

---

### User Story 2 — Guest/Reader xem chi tiết sách (Priority: P1)

Người dùng click vào sách để xem trang chi tiết: mô tả đầy đủ, thông tin tác giả, danh sách chương (đánh dấu free/premium), và ảnh bìa lớn.

**Why this priority**: Trang chi tiết là nơi người dùng quyết định có đọc/mua sách hay không.

**Independent Test**: Click vào 1 sách trên trang browse → thấy trang chi tiết đầy đủ metadata → thấy danh sách chương với icon khóa/mở → thấy thông tin tác giả.

**Acceptance Scenarios**:

1. **Given** sách đã xuất bản, **When** Guest truy cập /books/[slug], **Then** hiển thị: cover lớn, title, description, tên tác giả (pen_name + bio ngắn), danh sách danh mục, premium_mode (FREE hoặc PREMIUM + giá).
2. **Given** trang chi tiết sách, **When** hiển thị danh sách chương, **Then** mỗi chương hiện: title, số thứ tự, icon trạng thái (🔓 free / 🔒 premium). Chương free preview có badge "Miễn phí".
3. **Given** sách có premium_mode = PREMIUM, **When** Reader chưa mua xem trang chi tiết, **Then** hiển thị banner giá + nút "Mua ngay" nổi bật.
4. **Given** sách không tồn tại hoặc chưa xuất bản, **When** Guest truy cập /books/[slug], **Then** hiển thị trang 404.

---

### User Story 3 — Đọc chapter Markdown online (Priority: P1)

Reader mở chapter dạng Markdown và đọc nội dung được render đẹp trên trình duyệt: heading, paragraph, code block, danh sách, hình ảnh — tất cả trong dark mode.

**Why this priority**: Markdown rendering là core reading experience. Đa phần sách sẽ soạn bằng Markdown.

**Independent Test**: Mở chapter Markdown → thấy nội dung render đúng heading/code/list → scroll đến cuối → thấy nút "Chương tiếp theo".

**Acceptance Scenarios**:

1. **Given** chapter có content_markdown, **When** Reader truy cập /books/[slug]/chapters/[chapter-slug], **Then** hệ thống render Markdown thành HTML với: headings (h1-h6), paragraphs, bold/italic, code blocks (syntax highlight), lists, tables, images, links.
2. **Given** Markdown chứa mã HTML hoặc script, **When** hệ thống render, **Then** sanitize output (loại bỏ `<script>`, `onclick`, etc.) để chống XSS.
3. **Given** chapter Markdown, **When** Reader đọc trên mobile (width < 768px), **Then** nội dung responsive: text wrap, images scale, code blocks horizontal scroll.
4. **Given** chapter Markdown, **When** hiển thị, **Then** áp dụng dark theme nhất quán: nền tối, text sáng, code blocks có background riêng.

---

### User Story 4 — Đọc chapter PDF online (Priority: P1)

Reader mở chapter dạng PDF và xem trực tiếp trên trình duyệt bằng PDF viewer tích hợp — không cần tải về.

**Why this priority**: PDF là định dạng phổ biến, nhiều sách/tài liệu chỉ có dạng PDF.

**Independent Test**: Mở chapter PDF → thấy PDF viewer → scroll qua các trang → zoom in/out.

**Acceptance Scenarios**:

1. **Given** chapter có pdf_file_url, **When** Reader truy cập chapter, **Then** hệ thống hiển thị PDF viewer tích hợp (react-pdf hoặc pdfjs) render file trực tiếp trên trình duyệt.
2. **Given** PDF viewer, **When** Reader tương tác, **Then** hỗ trợ: scroll/swipe qua trang, zoom in/out, hiển thị số trang hiện tại / tổng trang.
3. **Given** file PDF lớn (>10 trang), **When** Reader mở chapter, **Then** hiển thị loading indicator trong khi tải, render progressive (trang đầu hiện trước, các trang sau lazy load).
4. **Given** file PDF không tải được (URL hết hạn, lỗi Storage), **When** Reader mở chapter, **Then** hiển thị thông báo lỗi "Không thể tải file PDF. Vui lòng thử lại sau."
5. **Given** Reader trên mobile, **When** xem PDF, **Then** PDF viewer responsive, hỗ trợ pinch-to-zoom.

---

### User Story 5 — Kiểm tra quyền truy cập chapter (Priority: P1)

Hệ thống tự động kiểm tra quyền truy cập khi Reader mở chapter. Chapter miễn phí → cho đọc. Chapter premium chưa mua → hiển thị paywall. Chapter premium đã mua → cho đọc.

**Why this priority**: Access control là ranh giới giữa nội dung free và premium, kết nối Feature 2 với Feature 3.

**Independent Test**: Mở chapter free → đọc bình thường. Mở chapter premium chưa mua → thấy paywall. Mua xong → mở lại → đọc bình thường.

**Acceptance Scenarios**:

1. **Given** chapter có is_free_preview = true, **When** bất kỳ user nào (Guest/Reader) truy cập, **Then** hiển thị nội dung đầy đủ.
2. **Given** chapter có is_premium = true và is_free_preview = false, **When** Guest truy cập, **Then** hiển thị paywall với nút "Đăng nhập để mua".
3. **Given** chapter premium, Reader chưa mua sách, **When** Reader truy cập, **Then** hiển thị paywall với thông tin sách, giá, nút "Mua ngay".
4. **Given** chapter premium, Reader đã có Purchase (status = COMPLETED) cho sách, **When** Reader truy cập, **Then** hiển thị nội dung đầy đủ (không paywall).
5. **Given** sách có premium_mode = FREE, **When** bất kỳ user nào truy cập bất kỳ chapter, **Then** hiển thị nội dung đầy đủ (tất cả chapter đều free).

---

### User Story 6 — Lưu và hiển thị tiến độ đọc (Priority: P2)

Reader đang đọc sách, hệ thống tự động lưu chapter đang đọc và phần trăm tiến độ. Khi quay lại, Reader tiếp tục từ vị trí cuối.

**Why this priority**: P2 vì hệ thống hoạt động được mà không cần lưu tiến độ (Reader chọn chapter thủ công). Nhưng reading progress cải thiện UX đáng kể.

**Independent Test**: Reader đọc chapter 3 → đóng trình duyệt → mở lại trang sách → thấy "Tiếp tục đọc: Chương 3 (60%)".

**Acceptance Scenarios**:

1. **Given** Reader đang đọc chapter, **When** Reader scroll qua nội dung, **Then** hệ thống tự động lưu reading_progress: chapter_id + percent (0-100) + last_read_at. Lưu debounce (mỗi 10 giây hoặc khi chuyển chapter).
2. **Given** Reader có reading_progress cho sách, **When** Reader truy cập trang chi tiết sách, **Then** hiển thị badge "Tiếp tục đọc: [Tên chương] ([percent]%)" với link trực tiếp.
3. **Given** Reader chưa đọc sách nào, **When** Reader truy cập trang chi tiết, **Then** không hiển thị badge tiếp tục đọc.
4. **Given** Guest (chưa đăng nhập) đọc sách, **When** Guest đọc chapter, **Then** KHÔNG lưu reading_progress (chỉ lưu cho Reader đã đăng nhập).

---

### User Story 7 — Chuyển chapter kế tiếp (Priority: P2)

Khi Reader đọc xong chapter, hệ thống hiển thị nút "Chương tiếp theo" để tiếp tục đọc liền mạch.

**Why this priority**: P2 vì Reader có thể quay lại danh sách chương thủ công. Nhưng nút "Tiếp theo" cải thiện reading flow đáng kể.

**Independent Test**: Đọc chapter 2 → scroll đến cuối → thấy nút "Chương tiếp theo: [Tên chapter 3]" → click → chuyển sang chapter 3.

**Acceptance Scenarios**:

1. **Given** Reader đọc chapter N, **When** chapter N+1 tồn tại (theo chapter_order), **Then** hiển thị footer với nút "Chương tiếp theo: [title chapter N+1]".
2. **Given** chapter N+1 là premium và Reader chưa mua, **When** hiển thị nút, **Then** nút vẫn hiện nhưng có icon 🔒 và tooltip "Premium — cần mua để đọc".
3. **Given** Reader đọc chapter cuối cùng, **When** không có chapter N+1, **Then** hiển thị thông báo "Bạn đã đọc hết sách này!" thay vì nút tiếp theo.
4. **Given** Reader đọc chapter N, **When** chapter N-1 tồn tại, **Then** hiển thị nút "Chương trước" ở header/navigation.

---

### Edge Cases

- **Sách không có chapter nào**: Trang chi tiết sách hiển thị thông báo "Sách chưa có nội dung" thay vì danh sách chương trống.
- **Chapter vừa có content_markdown vừa có pdf_file_url**: Ưu tiên render theo format_type của sách. Nếu MIXED, hiển thị tab để chọn.
- **Markdown chứa ảnh với URL ngoài**: Render bình thường nhưng nếu ảnh lỗi thì hiển thị alt text + placeholder.
- **PDF bị corrupt hoặc URL hết hạn**: Hiển thị error state + nút retry. Supabase Storage signed URL nên kiểm tra expiry.
- **Reading progress xung đột (đọc trên 2 tab)**: Dùng last_read_at để lấy bản ghi mới nhất, upsert (không duplicate).
- **Search với từ khóa rỗng**: Hiển thị toàn bộ sách (không filter), giống trang browse mặc định.
- **Danh mục không có sách nào**: Hiển thị "Chưa có sách trong danh mục này" thay vì grid trống.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-201**: Guest/Reader PHẢI có thể duyệt danh sách sách đã xuất bản trên trang chủ/browse dạng grid/card.
- **FR-202**: Hệ thống PHẢI hỗ trợ tìm kiếm sách theo từ khóa (title, description) case-insensitive, với phân trang (12 sách/trang).
- **FR-203**: Hệ thống PHẢI hỗ trợ lọc sách theo danh mục qua dropdown/sidebar, cập nhật URL query parameter.
- **FR-204**: Hệ thống PHẢI hiển thị trang chi tiết sách (/books/[slug]): cover, title, description, tác giả (pen_name + bio), danh sách chương (với icon free/premium), danh mục, premium_mode + giá.
- **FR-205**: Hệ thống PHẢI render chapter Markdown bằng Markdown renderer (react-markdown + rehype) với dark mode, hỗ trợ headings, code blocks, lists, tables, images, links. Output PHẢI được sanitize chống XSS.
- **FR-206**: Hệ thống PHẢI hiển thị chapter PDF bằng PDF viewer tích hợp (react-pdf/pdfjs): scroll trang, zoom, hiển thị số trang. Hỗ trợ progressive loading.
- **FR-207**: Hệ thống PHẢI kiểm tra quyền truy cập chapter: is_free_preview = true → cho đọc; is_premium = true + chưa mua → paywall; đã có Purchase COMPLETED → cho đọc; sách FREE → tất cả chapter đọc được.
- **FR-208**: Hệ thống PHẢI lưu reading progress cho Reader đã đăng nhập: chapter_id, percent (0-100), last_read_at. Upsert debounce (mỗi 10 giây). Guest KHÔNG lưu.
- **FR-209**: Hệ thống PHẢI hiển thị nút "Chương tiếp theo" (với title và icon free/premium) khi đọc xong chapter. Nếu chapter cuối → hiện "Bạn đã đọc hết sách này!".

### Non-Functional Requirements

- **NFR-201**: Trang danh sách sách (≤50 cuốn) PHẢI load trong ≤2 giây trên kết nối 4G.
- **NFR-202**: PDF viewer PHẢI render trang đầu tiên trong ≤3 giây cho file ≤20 trang trên desktop.
- **NFR-203**: Markdown renderer PHẢI render chapter ≤5000 từ trong ≤1 giây.
- **NFR-204**: Trang browse/detail PHẢI responsive trên desktop (≥1024px), tablet (768-1023px), mobile (<768px).
- **NFR-205**: Search API PHẢI phản hồi trong ≤1 giây cho database ≤1000 sách.
- **NFR-206**: Reading progress upsert PHẢI xử lý concurrent writes an toàn (upsert, không duplicate).

### Key Entities

- **ReadingProgress**: user_id (FK → profiles), book_id (FK → books), chapter_id (FK → chapters), percent (INTEGER 0-100), last_read_at (TIMESTAMPTZ). Composite UNIQUE: (user_id, book_id) — mỗi user chỉ có 1 reading_progress/sách.

### Quan hệ (liên quan Feature 2)

- ReadingProgress → profiles (N-1): nhiều progress cho 1 user
- ReadingProgress → books (N-1): nhiều progress cho 1 sách (từ nhiều user)
- ReadingProgress → chapters (N-1): progress trỏ đến chapter cuối đọc

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-201**: Guest có thể duyệt, tìm kiếm, và bắt đầu đọc chapter miễn phí trong vòng 1 phút từ lần đầu truy cập.
- **SC-202**: Markdown chapter (≤3000 từ) render hoàn chỉnh với dark mode, headings, code blocks trong ≤1 giây.
- **SC-203**: PDF chapter (≤15 trang) hiển thị trang đầu trong ≤3 giây, toàn bộ file trong ≤8 giây.
- **SC-204**: Reader đóng tab, mở lại sau 1 ngày, vẫn thấy "Tiếp tục đọc" đúng chapter và percent.
- **SC-205**: Search "lập trình" trên 100 sách trả kết quả trong ≤1 giây với phân trang đúng.
- **SC-206**: Trang chi tiết sách hiển thị đúng: metadata, danh sách chương với icon free/premium, thông tin tác giả.

---

## Các yêu cầu bị loại bỏ (so với 01-yeu-cau-bai-toan.md)

> Dưới đây là các FR gốc thuộc domain "Đọc sách, Duyệt, Tương tác" đã bị **bỏ hoặc đơn giản hóa** khi thu gọn scope.

### Bỏ hoàn toàn

| FR gốc | Tên | Lý do bỏ |
|---|---|---|
| FR-029 | Subscribe tác giả (Reader follow/unfollow Author) | Toàn bộ module Subscribe bị bỏ. Quá đơn giản (1 bảng, 2 API), không thể hiện kỹ năng đáng kể. Impact gần zero — hệ thống vẫn hoàn chỉnh mà không cần follow. |
| FR-034 | Đánh giá và nhận xét sách (Rating 1-5 + review text) | Toàn bộ module Đánh giá bị bỏ. Feature phổ biến nhưng không unique, không thuộc core business "tạo-bán-đọc". Bỏ để tập trung vào paywall + reading. |
| FR-035 | Quản lý danh sách yêu thích (Bookmarks/Favorites) | Ưu tiên Thấp ngay từ yêu cầu gốc. Thêm bảng + UI mà impact thấp. Reader dùng browser bookmark thay thế. |

### Đơn giản hóa

| FR gốc | Tên | Thay đổi |
|---|---|---|
| FR-023 | Quản lý thông tin cá nhân (Reader cập nhật profile, đổi mật khẩu) | Không tách FR riêng. Giữ mức cơ bản: Reader xem được profile info. Đổi mật khẩu dùng flow built-in của Supabase Auth (không custom UI). |
| FR-033 | Xem lịch sử đọc (danh sách sách đã đọc, vị trí gần nhất) | Gộp vào FR-208 (reading progress). Không tạo trang "Lịch sử đọc" riêng — reading progress hiển thị badge "Tiếp tục đọc" trên trang chi tiết sách là đủ. |

### Scope bị thu hẹp

| Khía cạnh | Scope gốc | Scope mới | Lý do |
|---|---|---|---|
| Social features | Subscribe + Review + Favorites (3 modules) | Không có module social nào | Cả 3 đều nice-to-have. Bỏ hết để tập trung effort vào core "tạo-bán-đọc". Nếu nhóm xong sớm có thể thêm Reviews làm bonus. |
| Reading history | Trang riêng hiển thị lịch sử đọc chi tiết | Badge "Tiếp tục đọc" trên trang chi tiết sách | Trang lịch sử riêng cần thêm route + UI + query phức tạp (aggregate). Badge inline đủ UX với effort nhỏ hơn nhiều. |
| Profile management | Form đầy đủ: đổi tên, avatar, email, password | Chỉ xem profile info. Đổi password dùng Supabase built-in | Custom password reset flow tốn effort (email verification, token) mà Supabase Auth đã có sẵn. |
| Database tables bỏ | subscriptions, reviews | Bỏ 2 bảng | Bỏ module → bỏ bảng tương ứng. Giảm từ 10 → 8 bảng. |
