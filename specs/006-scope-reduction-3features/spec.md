# Feature Specification: Thu gọn Scope — 3 Tính năng Cốt lõi

**Feature Branch**: `006-scope-reduction-3features`  
**Created**: 2026-04-09  
**Status**: Draft  
**Input**: Thu gọn project "Hệ thống quản lý thư viện sách e-book hiện đại" từ 8 modules/39 FRs xuống 3 features + 1 base infrastructure phù hợp bài tập nhóm 4 sinh viên, 10-16 tuần.

## Bối cảnh & Lý do

Project hiện tại có phạm vi quá rộng (8 modules, 39 FRs, 10 tables) cho một bài tập thực hành nhóm sinh viên. Cần thu gọn xuống 3 tính năng cốt lõi theo Approach A — "Full Business Model" — giữ lại vòng đời hoàn chỉnh: **tạo nội dung → bán nội dung → đọc nội dung**.

### Modules BỎ hoàn toàn
- ❌ Module Subscribe Tác giả (quá đơn giản, không cốt lõi)
- ❌ Module Đánh giá & Nhận xét (nice-to-have, không bắt buộc)
- ❌ Module Quản trị nặng (chỉ giữ Admin CRUD cơ bản, gộp vào Feature 1)
- ❌ Approval flow cho Author (bỏ FR-008, FR-020)
- ❌ CHAPTER_PREMIUM mode (chỉ giữ BOOK_PREMIUM)

### Actors giữ lại
- **Admin**: quản lý sách, user, danh mục (CRUD cơ bản)
- **Author**: tạo/quản lý sách + chapter của mình
- **Reader**: duyệt, tìm kiếm, đọc sách, mua premium
- **Guest**: duyệt sách công khai, đọc chapter miễn phí, đăng ký

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Author tạo và xuất bản sách (Priority: P1)

Tác giả đăng nhập hệ thống, tạo sách mới với đầy đủ metadata (tiêu đề, mô tả, ảnh bìa, danh mục). Sau đó thêm các chương theo định dạng Markdown hoặc upload PDF. Đánh dấu chương nào là free preview, thiết lập chế độ premium cho sách, rồi xuất bản.

**Why this priority**: Không có nội dung sách thì toàn bộ hệ thống không hoạt động. Đây là bước foundation.

**Independent Test**: Có thể test hoàn chỉnh bằng cách: đăng nhập Author → tạo sách → thêm 3 chương (1 free, 2 premium) → xuất bản → verify sách hiển thị trên trang public.

**Acceptance Scenarios**:

1. **Given** Author đã đăng nhập, **When** Author điền form tạo sách với title, description, cover image, chọn categories, **Then** hệ thống tạo sách mới với slug tự động, trạng thái draft.
2. **Given** sách draft tồn tại, **When** Author thêm chapter Markdown với nội dung text, **Then** chapter được lưu với content_markdown, chapter_order tự tăng.
3. **Given** sách draft tồn tại, **When** Author upload file PDF cho chapter, **Then** file được upload lên Supabase Storage, chapter lưu pdf_file_url.
4. **Given** sách có ít nhất 1 chapter, **When** Author bấm "Xuất bản", **Then** sách chuyển is_published = true, hiển thị cho Guest/Reader.
5. **Given** sách đã xuất bản, **When** Author bấm "Hủy xuất bản", **Then** sách chuyển is_published = false, ẩn khỏi trang public.

---

### User Story 2 — Reader đọc sách trực tuyến (Priority: P1)

Độc giả duyệt danh sách sách trên trang chủ, tìm kiếm theo từ khóa hoặc lọc theo danh mục. Chọn sách để xem chi tiết (metadata, danh sách chương, thông tin tác giả). Mở chương miễn phí và đọc trực tiếp trên web với PDF viewer hoặc Markdown renderer.

**Why this priority**: Đây là tính năng differentiator — biến "catalog sách" thành "thư viện e-book thực thụ". Nếu bỏ thì project chỉ là trang quản lý sách bình thường.

**Independent Test**: Guest truy cập trang chủ → duyệt sách → chọn sách → mở chapter free → đọc nội dung Markdown/PDF ngay trên trình duyệt.

**Acceptance Scenarios**:

1. **Given** trang chủ, **When** Guest/Reader truy cập, **Then** hiển thị danh sách sách đã xuất bản với cover, title, tác giả.
2. **Given** trang duyệt sách, **When** Reader nhập từ khóa vào ô tìm kiếm, **Then** hiển thị kết quả sách khớp title/description, có phân trang.
3. **Given** trang duyệt sách, **When** Reader chọn filter theo danh mục, **Then** chỉ hiển thị sách thuộc danh mục đó.
4. **Given** trang chi tiết sách, **When** Reader chọn chapter có is_free_preview = true, **Then** hệ thống render nội dung: Markdown renderer cho text, PDF viewer cho file PDF.
5. **Given** Reader đã đăng nhập và đang đọc chapter, **When** Reader đóng trình duyệt rồi quay lại, **Then** hệ thống ghi nhớ chapter cuối đọc và phần trăm tiến độ.
6. **Given** Reader đọc xong 1 chapter, **When** chapter kế tiếp tồn tại, **Then** hiển thị nút "Chương tiếp theo" để tiếp tục.

---

### User Story 3 — Reader mua sách premium và đọc nội dung đã mua (Priority: P2)

Độc giả đang đọc sách và gặp chapter premium (bị khóa). Hệ thống hiển thị paywall với giá sách. Reader bấm "Mua ngay", hệ thống mô phỏng thanh toán thành công, tự động mở khóa toàn bộ chapter premium. Reader có thể xem lại sách đã mua trong "Thư viện của tôi".

**Why this priority**: Tạo business model hoàn chỉnh. Demo paywall → mua → unlock rất ấn tượng. Tuy nhiên P2 vì hệ thống vẫn hoạt động được ở chế độ mọi sách FREE.

**Independent Test**: Reader click chapter premium → thấy paywall → bấm mua demo → chapter unlock → đọc nội dung → vào "Thư viện đã mua" thấy sách.

**Acceptance Scenarios**:

1. **Given** sách có premium_mode = PREMIUM và Reader chưa mua, **When** Reader click vào chapter có is_premium = true, **Then** hiển thị trang paywall với thông tin sách, giá, nút "Mua ngay".
2. **Given** paywall hiển thị, **When** Reader bấm "Mua ngay" (mock payment), **Then** hệ thống tạo Purchase record (status = COMPLETED), mở khóa toàn bộ chapter premium của sách đó.
3. **Given** Reader đã mua sách, **When** Reader truy cập bất kỳ chapter premium nào của sách, **Then** nội dung hiển thị bình thường (không có paywall).
4. **Given** Reader đã mua ít nhất 1 sách, **When** Reader truy cập trang "Thư viện đã mua", **Then** hiển thị danh sách sách đã mua với link tiếp tục đọc.
5. **Given** Guest (chưa đăng nhập) truy cập chapter premium, **When** Guest bấm "Mua ngay", **Then** chuyển hướng đến trang đăng nhập trước.

---

### User Story 4 — Admin quản lý hệ thống (Priority: P2)

Admin đăng nhập vào trang quản trị, xem danh sách sách/user/danh mục. Thực hiện các thao tác CRUD cơ bản: thêm/sửa/xóa sách, danh mục, quản lý người dùng (xem, đổi role, khóa tài khoản).

**Why this priority**: P2 vì Author có thể tự quản lý sách của mình. Admin panel là bổ sung cho việc quản lý tổng thể, nhưng hệ thống vẫn hoạt động mà không cần admin nặng.

**Independent Test**: Admin đăng nhập → vào /admin → xem danh sách sách → sửa 1 sách → xóa 1 sách → xem users → đổi role 1 user.

**Acceptance Scenarios**:

1. **Given** user có role ADMIN, **When** truy cập /admin/*, **Then** cho phép truy cập. User khác bị redirect về trang chủ.
2. **Given** trang Admin Books, **When** Admin xem danh sách, **Then** hiển thị tất cả sách (kể cả draft) với thông tin title, author, status, premium_mode.
3. **Given** trang Admin Categories, **When** Admin tạo danh mục mới với name và slug, **Then** danh mục được thêm vào hệ thống.
4. **Given** trang Admin Users, **When** Admin đổi role của 1 user từ READER sang AUTHOR, **Then** user đó có quyền tạo sách.

---

### User Story 5 — Guest đăng ký và đăng nhập (Priority: P1)

Khách truy cập hệ thống, duyệt sách công khai và đọc chapter miễn phí. Khi muốn mua premium hoặc lưu tiến độ đọc, Guest đăng ký tài khoản bằng email/password. Hệ thống tạo tài khoản Reader, tự động đăng nhập.

**Why this priority**: P1 vì auth là hạ tầng nền cho mọi tính năng. Không thể mua sách, lưu reading progress mà không đăng nhập.

**Independent Test**: Guest truy cập trang đăng ký → điền email/password → submit → tự động login → về trang chủ.

**Acceptance Scenarios**:

1. **Given** trang đăng ký, **When** Guest nhập email chưa tồn tại + password hợp lệ (≥6 ký tự), **Then** tạo tài khoản Reader, tạo profile, tự động đăng nhập, chuyển về trang chủ.
2. **Given** trang đăng ký, **When** Guest nhập email đã tồn tại, **Then** hiển thị lỗi "Email đã được sử dụng".
3. **Given** trang đăng nhập, **When** Reader nhập đúng email/password, **Then** tạo JWT session, chuyển về trang trước đó hoặc trang chủ.
4. **Given** Reader đã đăng nhập, **When** Reader bấm "Đăng xuất", **Then** xóa session, chuyển về trang chủ.

---

### Edge Cases

- **Sách không có chapter nào**: Hiển thị thông báo "Sách chưa có nội dung" trên trang chi tiết, không cho xuất bản.
- **Upload PDF quá lớn**: Giới hạn 50MB, hiển thị lỗi nếu vượt quá.
- **Markdown chứa XSS**: Sanitize HTML output khi render Markdown (dùng rehype-sanitize).
- **Reader mua sách 2 lần**: Check trùng purchase trước khi tạo, trả về purchase cũ nếu đã có.
- **Session hết hạn khi đang đọc**: Middleware refresh session tự động, nếu thất bại thì chuyển về trang đăng nhập.
- **Admin xóa sách đã có purchase**: Soft-delete hoặc đánh dấu is_published = false (không hard-delete sách có giao dịch).
- **Slug trùng lặp**: Auto-append suffix (-2, -3) khi tạo sách mới có slug trùng.

---

## Requirements *(mandatory)*

### Functional Requirements

**Base Infrastructure — Auth & Phân quyền**
- **FR-B01**: Hệ thống PHẢI cho phép Guest đăng ký tài khoản Reader bằng email và password qua Supabase Auth.
- **FR-B02**: Hệ thống PHẢI cho phép đăng nhập/đăng xuất với JWT session tự động.
- **FR-B03**: Hệ thống PHẢI phân quyền RBAC với 3 roles: ADMIN, AUTHOR, READER. Guest là trạng thái chưa đăng nhập.
- **FR-B04**: Middleware PHẢI bảo vệ routes /admin/* (chỉ ADMIN) và routes yêu cầu đăng nhập.
- **FR-B05**: Supabase RLS PHẢI được áp dụng tại tầng database cho mọi bảng.

**Feature 1 — Quản lý Nội dung Sách**
- **FR-101**: Author PHẢI có thể tạo sách mới với metadata: title, slug (auto-gen), description, cover image, format_type, premium_mode.
- **FR-102**: Author PHẢI có thể thêm/sửa/xóa chapter với: title, slug, chapter_order, content_markdown HOẶC pdf_file_url.
- **FR-103**: Author PHẢI có thể đánh dấu chapter là free preview (is_free_preview = true).
- **FR-104**: Author PHẢI có thể thiết lập premium_mode cho sách: FREE hoặc PREMIUM (2 chế độ duy nhất).
- **FR-105**: Author PHẢI có thể xuất bản / hủy xuất bản sách (is_published toggle).
- **FR-106**: Admin PHẢI có thể CRUD danh mục (categories) với name, slug, description.
- **FR-107**: Hệ thống PHẢI hỗ trợ gán nhiều danh mục cho 1 sách (quan hệ N-N qua book_categories).
- **FR-108**: Admin PHẢI có thể quản lý users: xem danh sách, đổi role, khóa tài khoản.
- **FR-109**: Hệ thống PHẢI upload ảnh bìa và file PDF lên Supabase Storage.
- **FR-110**: Author PHẢI có thể quản lý hồ sơ tác giả cơ bản (pen_name, bio, avatar).

**Feature 2 — Đọc sách Online**
- **FR-201**: Guest/Reader PHẢI có thể duyệt danh sách sách đã xuất bản trên trang chủ/browse.
- **FR-202**: Hệ thống PHẢI hỗ trợ tìm kiếm sách theo từ khóa (title, description) với phân trang.
- **FR-203**: Hệ thống PHẢI hỗ trợ lọc sách theo danh mục.
- **FR-204**: Hệ thống PHẢI hiển thị trang chi tiết sách: metadata, tác giả, danh sách chương.
- **FR-205**: Hệ thống PHẢI render chapter Markdown bằng Markdown renderer (react-markdown + rehype) với dark mode.
- **FR-206**: Hệ thống PHẢI hiển thị chapter PDF bằng PDF viewer trên trình duyệt.
- **FR-207**: Hệ thống PHẢI kiểm tra quyền truy cập chapter: free → cho đọc, premium chưa mua → paywall.
- **FR-208**: Hệ thống PHẢI lưu reading progress cho Reader đã đăng nhập: chapter cuối, phần trăm hoàn thành.
- **FR-209**: Hệ thống PHẢI hiển thị nút "Chương tiếp theo" khi đọc xong 1 chapter.

**Feature 3 — Premium & Thanh toán**
- **FR-301**: Khi Reader truy cập chapter premium chưa mua, hệ thống PHẢI hiển thị paywall với thông tin sách và giá.
- **FR-302**: Reader PHẢI có thể mua sách premium thông qua mock payment (1-click "Mua ngay").
- **FR-303**: Sau khi mua thành công, hệ thống PHẢI tạo Purchase record (status = COMPLETED) và mở khóa toàn bộ chapter premium.
- **FR-304**: Reader PHẢI có thể xem danh sách sách đã mua trong trang "Thư viện của tôi".
- **FR-305**: Guest truy cập paywall PHẢI được chuyển hướng đến trang đăng nhập trước khi mua.
- **FR-306**: Hệ thống PHẢI ngăn mua trùng (nếu đã có purchase COMPLETED cho sách, không tạo thêm).

### Key Entities

- **Profile**: Mở rộng auth.users — id, name, email, role (ADMIN/AUTHOR/READER), image, created_at.
- **AuthorProfile**: Hồ sơ tác giả — user_id (UNIQUE → 1-1 với profiles), pen_name, bio, avatar_url, social_links, is_verified.
- **Book**: Sách — author_id (FK → author_profiles), title, slug (UNIQUE), description, cover_image_url, format_type (MARKDOWN/PDF/MIXED), premium_mode (FREE/PREMIUM), is_published, book_price_cents.
- **Chapter**: Chương sách — book_id (FK → books), title, slug, chapter_order, content_markdown, pdf_file_url, is_free_preview, is_premium.
- **Category**: Danh mục — name, slug (UNIQUE), description.
- **BookCategory**: Bảng nối N-N — book_id, category_id.
- **Purchase**: Giao dịch mua — user_id, book_id, amount_cents, status (COMPLETED), currency, created_at.
- **ReadingProgress**: Tiến độ đọc — user_id, book_id, chapter_id, percent, last_read_at.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Author có thể tạo sách với 5 chương (mix Markdown + PDF) và xuất bản thành công trong vòng 10 phút.
- **SC-002**: Guest có thể duyệt, tìm kiếm, và bắt đầu đọc chapter miễn phí trong vòng 1 phút từ lần đầu truy cập.
- **SC-003**: Reader có thể hoàn tất flow đăng ký → mua sách premium → đọc chapter premium trong vòng 3 phút.
- **SC-004**: Hệ thống load trang danh sách sách (≤50 cuốn) trong ≤ 2 giây trên kết nối 4G.
- **SC-005**: PDF viewer render file ≤20 trang trong ≤ 3 giây trên desktop.
- **SC-006**: Admin có thể thực hiện 5 thao tác CRUD (tạo/sửa/xóa sách, danh mục, đổi role user) trong vòng 5 phút.
- **SC-007**: Hệ thống đạt tối thiểu 4 actors hoạt động đúng phân quyền: Guest → Reader → Author → Admin.

---

## Phụ lục: Mapping FRs cũ → mới

| FR cũ (01-yeu-cau-bai-toan.md) | Trạng thái | Mapping |
|---|---|---|
| FR-001 Đăng nhập quản trị | ✅ Giữ | FR-B02, FR-B04 |
| FR-002 Quản lý sách CRUD | ✅ Giữ | FR-101, FR-105 |
| FR-003 Quản lý danh mục CRUD | ✅ Giữ | FR-106 |
| FR-004 Quản lý người dùng | ✅ Giữ | FR-108 |
| FR-005 Quản lý tác giả | ✅ Đơn giản | FR-110 (Author tự quản lý) |
| FR-006 Upload PDF | ✅ Giữ | FR-109 |
| FR-007 Upload Markdown | ✅ Giữ | FR-102 |
| FR-008 Duyệt nội dung | ❌ Bỏ | Bỏ approval flow |
| FR-009 Quản lý chapter | ✅ Giữ | FR-102, FR-103 |
| FR-010 Thống kê hệ thống | ❌ Bỏ | Bỏ dashboard nặng |
| FR-011 Tìm kiếm admin | ❌ Đơn giản | Giữ mức cơ bản trong CRUD |
| FR-012 Gán vai trò | ✅ Giữ | FR-108 |
| FR-013 Đăng ký tác giả | ✅ Giữ | FR-110 |
| FR-014 Cập nhật hồ sơ tác giả | ✅ Gộp | FR-110 |
| FR-015 Tạo sách mới | ✅ Giữ | FR-101 |
| FR-016 Quản lý sách cá nhân | ✅ Giữ | FR-101, FR-105 |
| FR-017 Upload nội dung sách | ✅ Giữ | FR-109 |
| FR-018 Quản lý chapter | ✅ Gộp | FR-102 |
| FR-019 Thống kê sách Author | ❌ Bỏ | |
| FR-020 Gửi sách chờ duyệt | ❌ Bỏ | Bỏ approval flow |
| FR-021 Đăng ký tài khoản | ✅ Giữ | FR-B01 |
| FR-022 Đăng nhập/đăng xuất | ✅ Giữ | FR-B02 |
| FR-023 Quản lý thông tin cá nhân | ❌ Đơn giản | Giữ mức basic |
| FR-024 Duyệt danh mục sách | ✅ Giữ | FR-201, FR-203 |
| FR-025 Tìm kiếm sách | ✅ Giữ | FR-202 |
| FR-026 Xem chi tiết sách | ✅ Giữ | FR-204 |
| FR-027 Đọc PDF online | ✅ Giữ | FR-206 |
| FR-028 Đọc Markdown online | ✅ Giữ | FR-205 |
| FR-029 Subscribe tác giả | ❌ Bỏ | Bỏ module |
| FR-030 Mua chapter premium | ✅ Đơn giản | FR-302 (mua cả sách, không mua chapter) |
| FR-031 Mua sách premium | ✅ Giữ | FR-302, FR-303 |
| FR-032 Thư viện đã mua | ✅ Giữ | FR-304 |
| FR-033 Lịch sử đọc | ✅ Gộp | FR-208 |
| FR-034 Đánh giá sách | ❌ Bỏ | Bỏ module |
| FR-035 Danh sách yêu thích | ❌ Bỏ | |
| FR-036 Duyệt sách công khai | ✅ Giữ | FR-201 |
| FR-037 Xem chi tiết sách | ✅ Giữ | FR-204 |
| FR-038 Đọc chapter miễn phí | ✅ Giữ | FR-205, FR-206, FR-207 |
| FR-039 Đăng ký từ Guest | ✅ Giữ | FR-B01 |

**Tổng**: 39 FRs → 20 FRs giữ/gộp, 19 FRs bỏ/đơn giản.

---

## Phụ lục: Database Tables (8 bảng, giảm từ 10)

| Bảng | Giữ/Bỏ | Ghi chú |
|---|---|---|
| profiles | ✅ Giữ | User info, role |
| author_profiles | ✅ Giữ | Tác giả info |
| books | ✅ Giữ | Sách — bỏ CHAPTER_PREMIUM mode |
| chapters | ✅ Giữ | Chương sách |
| categories | ✅ Giữ | Danh mục |
| book_categories | ✅ Giữ | Nối N-N |
| purchases | ✅ Giữ | Đơn giản hóa — chỉ mua cả sách |
| reading_progress | ✅ Giữ | Tiến độ đọc |
| subscriptions | ❌ **BỎ** | Bỏ module Subscribe |
| reviews | ❌ **BỎ** | Bỏ module Đánh giá |

---

## Phụ lục: Phân công gợi ý (4 thành viên)

| Thành viên | Vai trò | Nhiệm vụ chính |
|---|---|---|
| A | Giao diện người dùng | Trang chủ, browse sách, chi tiết sách, reader (PDF/Markdown), dark theme responsive |
| B | Xử lý dữ liệu | CRUD sách/chapter/category Server Actions, API tìm kiếm, CSDL PostgreSQL, RLS |
| C | Auth & Premium | Đăng ký/đăng nhập, phân quyền middleware, purchase flow, paywall, access control |
| D | Admin & Triển khai | Trang quản trị (CRUD sách/user/category), upload file, deploy Vercel/Docker |
