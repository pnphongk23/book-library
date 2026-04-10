# Feature Specification: Quản lý Nội dung Sách

**Feature**: Feature 1 — Content Management  
**Created**: 2026-04-09  
**Status**: Draft  
**Priority**: P1 — Foundation  
**Depends on**: Base Infrastructure (Auth & RBAC)

---

## Bối cảnh

Đây là tính năng nền tảng của toàn bộ hệ thống. Không có nội dung sách thì hệ thống không hoạt động. Feature này bao gồm toàn bộ vòng đời quản lý nội dung: Author tạo sách → thêm chương → gán danh mục → thiết lập premium → xuất bản. Admin bổ sung quản lý tổng thể (CRUD sách, danh mục, users).

### Actors liên quan
- **Author**: tạo/quản lý sách + chapter của mình, quản lý hồ sơ tác giả
- **Admin**: CRUD danh mục, quản lý users (đổi role, khóa), xem/quản lý toàn bộ sách

### Phụ thuộc
- **Base Infrastructure**: Auth (Supabase Auth), RBAC (3 roles), Middleware route protection, RLS

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Author tạo sách mới (Priority: P1)

Tác giả đăng nhập hệ thống, điền form tạo sách với đầy đủ metadata (tiêu đề, mô tả, ảnh bìa, chế độ premium). Hệ thống tạo sách draft với slug tự động.

**Why this priority**: Không có sách = không có hệ thống. Đây là bước đầu tiên trong toàn bộ vòng đời nội dung.

**Independent Test**: Đăng nhập Author → điền form tạo sách → submit → verify sách draft xuất hiện trong danh sách "Sách của tôi".

**Acceptance Scenarios**:

1. **Given** Author đã đăng nhập, **When** Author điền form tạo sách với title, description, chọn categories, **Then** hệ thống tạo sách mới với slug tự động từ title, trạng thái is_published = false (draft).
2. **Given** Author tạo sách, **When** Author upload ảnh bìa (PNG/JPG ≤5MB), **Then** file được upload lên Supabase Storage, sách lưu cover_image_url.
3. **Given** Author tạo sách, **When** Author chọn premium_mode = PREMIUM và nhập giá (book_price_cents), **Then** sách được lưu với chế độ premium và giá tương ứng.
4. **Given** Author tạo sách, **When** Author chọn premium_mode = FREE, **Then** sách được lưu miễn phí, book_price_cents = 0.
5. **Given** sách có title trùng slug với sách khác, **When** hệ thống generate slug, **Then** auto-append suffix (-2, -3) để đảm bảo slug UNIQUE.

---

### User Story 2 — Author quản lý chapter (Priority: P1)

Tác giả thêm các chương cho sách. Mỗi chương có thể là nội dung Markdown (soạn trực tiếp) hoặc file PDF (upload). Author đánh dấu chương nào miễn phí (free preview) để thu hút người đọc.

**Why this priority**: Chapter là đơn vị nội dung cơ bản. Reader đọc sách = đọc từng chapter.

**Independent Test**: Mở sách draft → thêm 3 chương (1 Markdown + 1 PDF + 1 Markdown) → đánh dấu chương 1 là free preview → verify danh sách chương hiển thị đúng thứ tự.

**Acceptance Scenarios**:

1. **Given** sách draft tồn tại, **When** Author thêm chapter Markdown với title và nội dung text, **Then** chapter được lưu với content_markdown, chapter_order tự tăng theo thứ tự thêm.
2. **Given** sách draft tồn tại, **When** Author thêm chapter PDF bằng cách upload file (≤50MB), **Then** file được upload lên Supabase Storage, chapter lưu pdf_file_url.
3. **Given** chapter tồn tại, **When** Author bật is_free_preview = true, **Then** chapter được đánh dấu miễn phí, Guest/Reader đọc được mà không cần mua.
4. **Given** sách có nhiều chapter, **When** Author kéo thả hoặc nhập số thứ tự, **Then** chapter_order cập nhật, danh sách chương sắp xếp lại.
5. **Given** chapter tồn tại, **When** Author sửa nội dung (title, content, hoặc upload PDF mới), **Then** chapter được cập nhật, file cũ trên Storage bị thay thế.
6. **Given** chapter tồn tại, **When** Author xóa chapter, **Then** chapter bị xóa, chapter_order của các chương sau tự giảm.

---

### User Story 3 — Author xuất bản / hủy xuất bản sách (Priority: P1)

Khi sách đã có nội dung đầy đủ, Author xuất bản để sách hiển thị trên trang public. Author cũng có thể hủy xuất bản để ẩn sách.

**Why this priority**: Xuất bản là bước cuối trong vòng đời nội dung. Không xuất bản = Reader không thấy sách.

**Independent Test**: Tạo sách với ≥1 chapter → bấm xuất bản → verify sách hiển thị trên trang browse public → bấm hủy xuất bản → verify sách biến mất.

**Acceptance Scenarios**:

1. **Given** sách có ít nhất 1 chapter, **When** Author bấm "Xuất bản", **Then** sách chuyển is_published = true, hiển thị cho Guest/Reader trên trang public.
2. **Given** sách không có chapter nào, **When** Author bấm "Xuất bản", **Then** hiển thị lỗi "Sách cần có ít nhất 1 chương trước khi xuất bản".
3. **Given** sách đã xuất bản, **When** Author bấm "Hủy xuất bản", **Then** sách chuyển is_published = false, ẩn khỏi trang public. Reader đã mua vẫn giữ quyền truy cập.

---

### User Story 4 — Admin quản lý danh mục (Priority: P2)

Admin tạo, sửa, xóa các danh mục phân loại sách. Danh mục dùng để Reader lọc sách theo chủ đề.

**Why this priority**: P2 vì Author vẫn có thể tạo sách mà không cần danh mục. Danh mục hỗ trợ UX browse/filter.

**Independent Test**: Admin đăng nhập → vào /admin/categories → tạo danh mục mới → sửa tên → xóa → verify.

**Acceptance Scenarios**:

1. **Given** trang Admin Categories, **When** Admin tạo danh mục với name, slug, description, **Then** danh mục được thêm vào hệ thống.
2. **Given** danh mục tồn tại, **When** Admin sửa name/description, **Then** danh mục được cập nhật.
3. **Given** danh mục không có sách nào gán, **When** Admin xóa danh mục, **Then** danh mục bị xóa.
4. **Given** danh mục có sách đã gán, **When** Admin xóa danh mục, **Then** hiển thị cảnh báo và yêu cầu xác nhận. Nếu xác nhận, xóa danh mục và bỏ liên kết N-N.
5. **Given** form tạo/sửa sách, **When** Author/Admin chọn nhiều danh mục, **Then** hệ thống tạo/cập nhật bản ghi book_categories (quan hệ N-N).

---

### User Story 5 — Admin quản lý users (Priority: P2)

Admin xem danh sách người dùng, đổi role (READER → AUTHOR hoặc ngược lại), khóa tài khoản vi phạm.

**Why this priority**: P2 vì hệ thống hoạt động cơ bản mà không cần quản lý user nặng. Nhưng cần cho demo admin panel.

**Independent Test**: Admin vào /admin/users → xem danh sách → đổi role 1 user → khóa 1 user → verify.

**Acceptance Scenarios**:

1. **Given** trang Admin Users, **When** Admin xem danh sách, **Then** hiển thị tất cả users với name, email, role, trạng thái, ngày tạo. Có phân trang.
2. **Given** user có role READER, **When** Admin đổi role sang AUTHOR, **Then** user có quyền tạo sách, hệ thống tạo author_profiles nếu chưa có.
3. **Given** user đang hoạt động, **When** Admin khóa tài khoản, **Then** user không thể đăng nhập, session hiện tại bị vô hiệu.

---

### User Story 6 — Author quản lý hồ sơ tác giả (Priority: P2)

Author cập nhật thông tin hồ sơ tác giả: bút danh, tiểu sử, ảnh đại diện, liên kết mạng xã hội.

**Why this priority**: P2 vì hồ sơ tác giả hiển thị trên trang chi tiết sách, hỗ trợ branding nhưng không bắt buộc cho chức năng cốt lõi.

**Independent Test**: Author vào trang profile → cập nhật pen_name, bio, avatar → verify hiển thị trên trang chi tiết sách.

**Acceptance Scenarios**:

1. **Given** user có role AUTHOR, **When** truy cập trang hồ sơ tác giả, **Then** hiển thị form với pen_name, bio, avatar_url, social_links.
2. **Given** form hồ sơ, **When** Author cập nhật và submit, **Then** author_profiles được cập nhật.
3. **Given** Author chưa có author_profiles, **When** Author lần đầu truy cập trang hồ sơ, **Then** hệ thống tạo bản ghi author_profiles mặc định.

---

### Edge Cases

- **Sách không có chapter**: Không cho xuất bản, hiển thị thông báo rõ ràng.
- **Upload ảnh bìa sai định dạng**: Chỉ chấp nhận PNG/JPG/WebP ≤5MB. Hiển thị lỗi nếu sai.
- **Upload PDF quá lớn**: Giới hạn 50MB, hiển thị lỗi nếu vượt quá.
- **Slug trùng lặp**: Auto-append suffix (-2, -3) khi tạo sách/chapter mới có slug trùng.
- **Admin xóa sách đã có purchase**: Không hard-delete, chỉ đánh dấu is_published = false.
- **Author xóa chapter cuối cùng của sách đã xuất bản**: Tự động chuyển sách về draft (is_published = false).
- **Danh mục bị xóa khi có sách gán**: Xóa liên kết N-N, sách vẫn tồn tại nhưng mất danh mục đó.

---

## Requirements *(mandatory)*

### Functional Requirements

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

### Non-Functional Requirements

- **NFR-101**: Thao tác tạo/sửa sách PHẢI phản hồi trong ≤2 giây (không tính thời gian upload file).
- **NFR-102**: Upload file PHẢI hiển thị progress bar và hỗ trợ retry khi lỗi mạng.
- **NFR-103**: Slug PHẢI URL-safe, lowercase, không dấu tiếng Việt.
- **NFR-104**: Admin panel PHẢI chỉ truy cập được bởi user có role ADMIN (middleware + RLS).

### Key Entities

- **Book**: author_id (FK → author_profiles), title, slug (UNIQUE), description, cover_image_url, format_type (MARKDOWN/PDF/MIXED), premium_mode (FREE/PREMIUM), is_published, book_price_cents, created_at, updated_at.
- **Chapter**: book_id (FK → books), title, slug, chapter_order, content_markdown, pdf_file_url, is_free_preview, is_premium, created_at, updated_at.
- **Category**: id, name, slug (UNIQUE), description, created_at.
- **BookCategory**: book_id (FK → books), category_id (FK → categories) — composite PK.
- **AuthorProfile**: user_id (UNIQUE FK → profiles), pen_name, bio, avatar_url, social_links (JSONB), is_verified, created_at.

### Quan hệ

- **1-1**: profiles ↔ author_profiles (qua user_id UNIQUE)
- **1-N**: author_profiles → books, books → chapters
- **N-N**: books ↔ categories (qua book_categories)

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-101**: Author có thể tạo sách với 5 chương (mix Markdown + PDF) và xuất bản thành công trong vòng 10 phút.
- **SC-102**: Admin có thể tạo 5 danh mục, gán vào 3 sách, và xem kết quả lọc trong vòng 3 phút.
- **SC-103**: Admin có thể đổi role 1 user và khóa 1 user trong vòng 1 phút.
- **SC-104**: Hệ thống xử lý upload file PDF 20MB thành công trong ≤10 giây trên kết nối 4G.
- **SC-105**: Slug auto-generation xử lý đúng các trường hợp: tiếng Việt có dấu, ký tự đặc biệt, slug trùng.

---

## Các yêu cầu bị loại bỏ (so với 01-yeu-cau-bai-toan.md)

> Dưới đây là các FR gốc thuộc domain "Quản lý nội dung & Quản trị" đã bị **bỏ hoặc đơn giản hóa** khi thu gọn scope.

### Bỏ hoàn toàn

| FR gốc | Tên | Lý do bỏ |
|---|---|---|
| FR-008 | Duyệt nội dung sách (Admin phê duyệt trước xuất bản) | Approval flow phức tạp hóa không cần thiết cho bài tập nhóm. Author tự publish trực tiếp, Admin chỉ quản lý CRUD. |
| FR-010 | Xem thống kê hệ thống (dashboard tổng quan) | Dashboard thống kê nặng (charts, aggregate queries) tốn effort lớn mà không thuộc core business. Bỏ toàn bộ module stats. |
| FR-019 | Theo dõi thống kê sách cá nhân (Author xem lượt đọc/mua/đánh giá) | Cùng lý do FR-010 — stats là nice-to-have, không phải core. |
| FR-020 | Gửi sách chờ duyệt (Author submit → Admin approve) | Cùng lý do FR-008 — bỏ approval flow. |

### Đơn giản hóa

| FR gốc | Tên | Thay đổi |
|---|---|---|
| FR-005 | Quản lý tác giả CRUD (Admin tạo/sửa/xóa hồ sơ tác giả) | Admin không cần CRUD tác giả riêng. Author tự quản lý hồ sơ của mình (FR-110). Admin chỉ đổi role READER → AUTHOR qua FR-108. |
| FR-007 | Upload nội dung Markdown (Admin upload) | Admin không cần upload riêng. Author tự soạn/upload Markdown qua FR-102. |
| FR-011 | Tìm kiếm và lọc dữ liệu quản trị | Không tách FR riêng. Giữ mức filter/search cơ bản tích hợp sẵn trong các trang CRUD admin (không cần advanced search). |
| FR-012 | Gán vai trò người dùng | Gộp vào FR-108 (Admin quản lý users). Không tách thành FR riêng vì chỉ là 1 thao tác trong trang quản lý user. |
| FR-014 | Cập nhật hồ sơ tác giả | Gộp vào FR-110. Không tách "tạo" và "cập nhật" thành 2 FR — cùng 1 form, cùng 1 logic. |
| FR-018 | Quản lý chapter sách (Author) | Gộp vào FR-102. FR gốc tách riêng chapter management cho Author, nhưng logic giống hệt FR-102 — không cần 2 FR. |

### Scope bị thu hẹp

| Khía cạnh | Scope gốc | Scope mới | Lý do |
|---|---|---|---|
| Premium modes | 3 chế độ: FREE, BOOK_PREMIUM, CHAPTER_PREMIUM | 2 chế độ: FREE, PREMIUM | CHAPTER_PREMIUM tăng gấp đôi logic access control + purchase. Bỏ để giảm effort 50%. |
| Admin dashboard | Dashboard đầy đủ: charts, aggregate, doanh thu | Không có dashboard riêng — chỉ CRUD tables | Dashboard cần chart library + complex queries, effort lớn mà demo impact thấp hơn so với paywall flow. |
| Author approval | Author submit → Admin review → approve/reject | Author tự publish trực tiếp | Approval flow cần thêm trạng thái sách (PENDING_REVIEW), notification, UI review — quá phức tạp cho 4 người 10-16 tuần. |
