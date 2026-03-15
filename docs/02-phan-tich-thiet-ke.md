# PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG
## Đề tài: Hệ thống quản lý thư viện sách e-book hiện đại

---

## 0. Tổng quan hệ thống

### 0.1 Mục tiêu
Xây dựng một web app quản lý thư viện e-book hiện đại, hỗ trợ:
- **Quản trị nội dung** (Admin/Author): upload sách PDF/Markdown, quản lý chương, danh mục, xuất bản.
- **Trải nghiệm đọc** (Reader/Guest): duyệt sách, đọc online, theo dõi tiến độ, đánh giá.
- **Mô hình kinh doanh nội dung số**: free, premium theo sách hoặc premium theo chương.
- **Tương tác tác giả**: subscribe tác giả để theo dõi tác phẩm mới.

### 0.2 Phạm vi người dùng
- **Guest**: người dùng chưa đăng nhập, có thể xem catalog công khai và nội dung free preview.
- **Reader**: người dùng đã đăng ký, có thể đọc nội dung được cấp quyền, mua premium, đánh giá.
- **Author**: người dùng có hồ sơ tác giả, có quyền tạo/quản lý sách của mình.
- **Admin**: quản trị toàn hệ thống, quản lý users, nội dung và cấu hình vận hành.

### 0.3 Công nghệ sử dụng
- Frontend: **Next.js 15**, **TypeScript**, **Tailwind CSS**
- Backend/API: Next.js Route Handlers + Server Actions
- BaaS: **Supabase** (Database, Auth, Storage)
- Database: **Supabase PostgreSQL** (managed)
- Giao diện: **Modern Dark Theme + Glassmorphism**

---

## 1. Mô tả chức năng hệ thống theo module

## 1.1 Module Xác thực & Phân quyền

### Mục đích
Đảm bảo người dùng được định danh đúng, truy cập đúng tài nguyên theo role.

### Chức năng con
1. Đăng ký tài khoản (email + mật khẩu) qua Supabase Auth.
2. Đăng nhập/đăng xuất qua Supabase Auth.
3. Quản lý phiên đăng nhập (session) qua Supabase Auth (JWT tự động).
4. Phân quyền theo vai trò: ADMIN, AUTHOR, READER (Guest là chưa đăng nhập).
5. Cập nhật thông tin cá nhân và avatar (lưu trữ qua Supabase Storage).
6. Quên mật khẩu/xác minh email (tích hợp sẵn trong Supabase Auth).

### Luồng xử lý chính
1. Người dùng gửi thông tin đăng ký/đăng nhập.
2. Supabase Auth kiểm tra tính hợp lệ dữ liệu.
3. Tạo bản ghi trong bảng `auth.users` (Supabase quản lý) và bảng `profiles` (custom).
4. Cấp JWT session token, áp dụng middleware + RLS bảo vệ route theo role.
5. Trả kết quả thành công/thất bại và chuyển hướng màn hình phù hợp.

---

## 1.2 Module Quản lý Sách

### Mục đích
Cho phép Author/Admin tạo, chỉnh sửa, xuất bản sách và chương theo định dạng PDF/Markdown/Mixed.

### Chức năng con
1. Tạo sách mới (metadata: title, slug, mô tả, cover, pricing mode).
2. Upload file PDF cho sách/chương.
3. Soạn thảo Markdown cho chương.
4. Quản lý thứ tự chương, trạng thái publish chương.
5. Thiết lập chế độ premium:
   - FREE
   - BOOK_PREMIUM
   - CHAPTER_PREMIUM
6. Xuất bản/hủy xuất bản sách.

### Luồng xử lý chính
1. Author/Admin tạo draft sách.
2. Thêm chapter và nội dung (Markdown/PDF).
3. Chọn premium mode, giá bán (nếu có).
4. Kiểm tra tính đầy đủ thông tin.
5. Chuyển `isPublished = true`, lưu `publishedAt`.
6. Sách hiển thị trên catalog client.

---

## 1.3 Module Quản lý Danh mục

### Mục đích
Tổ chức kho sách theo chủ đề để tối ưu tìm kiếm, phân loại và gợi ý.

### Chức năng con
1. Tạo/sửa/xóa danh mục (Category).
2. Gán nhiều danh mục cho một sách (N-N qua BookCategory).
3. Lọc sách theo danh mục, slug SEO.

### Luồng xử lý chính
1. Admin tạo danh mục.
2. Author/Admin gán danh mục cho sách.
3. Hệ thống đồng bộ bảng nối BookCategory.
4. Client truy vấn danh mục để hiển thị danh sách sách tương ứng.

---

## 1.4 Module Đọc sách Online

### Mục đích
Cung cấp trải nghiệm đọc mượt, hỗ trợ bảo vệ nội dung premium và theo dõi tiến độ.

### Chức năng con
1. Mở sách theo slug.
2. Kiểm tra quyền truy cập từng sách/chapter (free, preview, đã mua).
3. Render Markdown/PDF viewer.
4. Ghi nhận ReadingProgress theo chương/vị trí đọc (JSON position).
5. Gợi ý chapter kế tiếp, tiếp tục đọc.

### Luồng xử lý chính
1. User chọn sách/chapter.
2. Hệ thống kiểm tra `premiumMode` + quyền mua.
3. Nếu hợp lệ: trả nội dung và cập nhật tiến độ.
4. Nếu chưa đủ quyền: hiển thị paywall + CTA mua.

---

## 1.5 Module Subscribe Tác giả

### Mục đích
Tăng tương tác Reader-Author, giữ chân người dùng qua nội dung theo dõi.

### Chức năng con
1. Reader subscribe/unsubscribe tác giả.
2. Hiển thị danh sách tác giả đang theo dõi.
3. Gợi ý sách mới từ tác giả đã subscribe.

### Luồng xử lý chính
1. Reader truy cập trang AuthorProfile.
2. Bấm Subscribe.
3. Hệ thống tạo bản ghi Subscription (nếu chưa tồn tại).
4. Feed người dùng ưu tiên nội dung từ tác giả đã theo dõi.

---

## 1.6 Module Premium & Thanh toán

### Mục đích
Triển khai cơ chế mua nội dung số và mở khóa quyền truy cập.

### Chức năng con
1. Tạo đơn mua theo `targetType` (BOOK/CHAPTER).
2. Khởi tạo trạng thái giao dịch `PENDING`.
3. Xử lý callback thành công/thất bại từ cổng thanh toán.
4. Cập nhật `Purchase.status`.
5. Mở khóa nội dung khi `COMPLETED`.
6. Hỗ trợ hoàn tiền logic (`REFUNDED`) nếu cần.

### Luồng xử lý chính
1. User chọn mua sách/chapter.
2. Hệ thống tạo Purchase PENDING.
3. Redirect thanh toán.
4. Nhận callback và xác thực chữ ký/giao dịch.
5. Cập nhật COMPLETED/FAILED.
6. Nếu COMPLETED thì cho phép truy cập nội dung premium.

---

## 1.7 Module Đánh giá & Nhận xét

### Mục đích
Thu thập phản hồi chất lượng sách, tăng độ tin cậy hệ thống.

### Chức năng con
1. Reader đánh giá sao (1-5).
2. Viết nhận xét chi tiết.
3. Chỉnh sửa/xóa nhận xét của bản thân.
4. Kiểm duyệt hiển thị (`isVisible`) bởi Admin.
5. Tính rating trung bình sách.

### Luồng xử lý chính
1. Reader gửi rating + content.
2. Hệ thống kiểm tra điều kiện (đã đăng nhập, dữ liệu hợp lệ).
3. Lưu vào Review.
4. Cập nhật thống kê hiển thị ngoài giao diện.

---

## 1.8 Module Quản trị hệ thống

### Mục đích
Giám sát và điều phối toàn bộ dữ liệu nền tảng.

### Chức năng con
1. Quản lý user/role.
2. Quản lý author profile xác thực (`isVerified`).
3. Quản lý sách/chương/danh mục.
4. Quản lý giao dịch mua và xử lý sự cố thanh toán.
5. Quản trị nội dung review vi phạm.
6. Dashboard báo cáo cơ bản (số sách, số giao dịch, doanh thu).

### Luồng xử lý chính
1. Admin truy cập dashboard.
2. Chọn module quản trị.
3. Thực hiện thao tác CRUD/duyệt.
4. Hệ thống ghi log và cập nhật dữ liệu theo quyền Admin.

---

## 2. Sơ đồ Use Case tổng quát

## 2.1 Danh sách Actor → Use Cases chính

| Actor | Use Cases chính |
|---|---|
| Guest | Xem trang chủ, tìm kiếm sách, xem chi tiết sách, đọc preview miễn phí, đăng ký tài khoản, đăng nhập |
| Reader | Cập nhật hồ sơ, đọc sách online, theo dõi tiến độ, mua sách/chapter premium, subscribe tác giả, đánh giá sách |
| Author | Tạo hồ sơ tác giả, tạo/sửa/xuất bản sách, quản lý chương, theo dõi lượt đọc/đánh giá sách của mình |
| Admin | Quản lý users/roles, kiểm duyệt sách/chapter/review, quản lý danh mục, quản lý giao dịch, xác thực tác giả |
| Payment Gateway (External) | Nhận yêu cầu thanh toán, trả callback trạng thái giao dịch |

## 2.2 Sơ đồ tương tác Actor – Use Case (Mermaid flowchart LR)

```mermaid
flowchart LR
    Guest[Guest]
    Reader[Reader]
    Author[Author]
    Admin[Admin]
    PG[Payment Gateway]

    UC1([Đăng ký/Đăng nhập])
    UC2([Duyệt & Tìm kiếm sách])
    UC3([Đọc sách online])
    UC4([Mua Premium])
    UC5([Subscribe tác giả])
    UC6([Đánh giá sách])
    UC7([Upload/Quản lý sách])
    UC8([Quản lý danh mục])
    UC9([Quản trị users & giao dịch])

    Guest --> UC1
    Guest --> UC2
    Guest --> UC3

    Reader --> UC2
    Reader --> UC3
    Reader --> UC4
    Reader --> UC5
    Reader --> UC6

    Author --> UC7
    Author --> UC2

    Admin --> UC7
    Admin --> UC8
    Admin --> UC9

    UC4 <--> PG
```

---

## 3. Đặc tả Use Case chi tiết

## 3.1 UC-01: Đăng ký tài khoản

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-01 |
| Tên Use Case | Đăng ký tài khoản |
| Actor | Guest |
| Mô tả | Guest tạo tài khoản Reader mới bằng email và mật khẩu |
| Tiền điều kiện | Guest chưa đăng nhập; email chưa tồn tại trong hệ thống |
| Hậu điều kiện | Tài khoản User mới được tạo với role mặc định READER; có thể đăng nhập ngay hoặc sau xác minh email |

**Luồng chính**
1. Guest mở trang đăng ký.
2. Nhập họ tên, email, mật khẩu.
3. Hệ thống validate định dạng dữ liệu.
4. Hệ thống kiểm tra email đã tồn tại chưa.
5. Mã hóa mật khẩu (`passwordHash`).
6. Tạo bản ghi User mới.
7. Tạo session đăng nhập (nếu auto-login bật).
8. Điều hướng đến trang chính/trang hồ sơ.

**Luồng phụ**
- 4a. Nếu hệ thống yêu cầu xác minh email: tạo VerificationToken và gửi email xác thực.

**Luồng ngoại lệ**
- E1: Email đã tồn tại → trả thông báo “Email đã được sử dụng”.
- E2: Mật khẩu không đạt chính sách → yêu cầu nhập lại.
- E3: Lỗi hệ thống DB/Mail → trả thông báo thất bại, cho phép thử lại.

---

## 3.2 UC-02: Đọc sách online

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-02 |
| Tên Use Case | Đọc sách online |
| Actor | Guest, Reader |
| Mô tả | Người dùng mở sách/chapter để đọc trực tuyến theo quyền truy cập |
| Tiền điều kiện | Sách/chapter đã được publish; nếu premium thì user phải có quyền tương ứng |
| Hậu điều kiện | Nội dung được hiển thị hoặc paywall; cập nhật ReadingProgress khi đọc |

**Luồng chính**
1. Actor chọn sách từ catalog.
2. Hệ thống tải metadata sách + danh sách chương.
3. Actor chọn chương cần đọc.
4. Hệ thống kiểm tra điều kiện truy cập (FREE/PREVIEW/PURCHASED).
5. Nếu đủ quyền, render nội dung Markdown hoặc PDF viewer.
6. Ghi nhận vị trí đọc và phần trăm hoàn thành.
7. Gợi ý đọc tiếp chương kế.

**Luồng phụ**
- 5a. Nếu là Guest ở chương preview miễn phí: cho đọc nhưng giới hạn theo `isFreePreview`.

**Luồng ngoại lệ**
- E1: Chương chưa publish → trả 404/forbidden.
- E2: Nội dung premium chưa mua → hiển thị paywall + nút mua.
- E3: Lỗi tải file PDF → fallback sang thông báo lỗi + thử lại.

---

## 3.3 UC-03: Mua chapter/sách premium

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-03 |
| Tên Use Case | Mua chapter/sách premium |
| Actor | Reader, Payment Gateway |
| Mô tả | Reader thanh toán để mở khóa nội dung premium theo sách hoặc theo chương |
| Tiền điều kiện | Reader đã đăng nhập; nội dung mục tiêu là premium; chưa được mở khóa trước đó |
| Hậu điều kiện | Purchase có trạng thái COMPLETED/FAILED; quyền đọc được cập nhật nếu thành công |

**Luồng chính**
1. Reader bấm “Mua ngay” tại sách/chapter.
2. Hệ thống xác định `targetType` và số tiền.
3. Tạo Purchase trạng thái PENDING.
4. Chuyển Reader sang cổng thanh toán.
5. Reader hoàn tất thanh toán.
6. Payment Gateway callback về hệ thống.
7. Hệ thống xác minh callback, cập nhật Purchase = COMPLETED.
8. Mở khóa quyền đọc và điều hướng Reader quay lại nội dung.

**Luồng phụ**
- 2a. Nếu Reader đã mua trước đó: bỏ qua thanh toán, mở đọc ngay.
- 7a. Nếu callback chậm: trạng thái vẫn PENDING và có cơ chế polling/retry đồng bộ.

**Luồng ngoại lệ**
- E1: Thanh toán thất bại → Purchase = FAILED, hiển thị thông báo.
- E2: Callback sai chữ ký → từ chối cập nhật, ghi log an ninh.
- E3: Hoàn tiền sau giao dịch → Purchase = REFUNDED, thu hồi quyền đọc theo chính sách.

---

## 3.4 UC-04: Upload sách mới (Admin/Author)

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-04 |
| Tên Use Case | Upload sách mới |
| Actor | Author, Admin |
| Mô tả | Author/Admin tạo sách mới, thêm nội dung chương và xuất bản |
| Tiền điều kiện | Đã đăng nhập; có quyền Author hoặc Admin; có AuthorProfile hợp lệ |
| Hậu điều kiện | Sách/chương được lưu vào hệ thống; có thể ở trạng thái draft hoặc published |

**Luồng chính**
1. Actor vào trang quản lý sách.
2. Chọn “Tạo sách mới”.
3. Nhập metadata sách (title, slug, description, cover, formatType).
4. Chọn premium mode và giá.
5. Thêm chương, upload PDF hoặc nhập Markdown.
6. Lưu bản nháp.
7. Kiểm tra lại nội dung và chuyển publish.
8. Hệ thống ghi `publishedAt`, hiển thị sách ngoài client.

**Luồng phụ**
- 5a. Nếu format MIXED: có chương Markdown và chương PDF trong cùng sách.
- 7a. Admin có thể publish sách thay cho Author.

**Luồng ngoại lệ**
- E1: Slug trùng → yêu cầu đổi slug.
- E2: Thiếu dữ liệu bắt buộc → không cho publish.
- E3: Upload file lỗi/định dạng sai → báo lỗi và yêu cầu upload lại.

---

## 4. Thiết kế cơ sở dữ liệu

## 4.1 Sơ đồ ERD (Mermaid)

> **Ghi chú**: Bảng `auth.users` do Supabase Auth quản lý tự động (session, token, xác thực). Bảng `profiles` là bảng custom chứa thông tin mở rộng của user, liên kết 1-1 với `auth.users` qua `id`.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : extends
    PROFILES ||--o| AUTHOR_PROFILE : has
    PROFILES ||--o{ SUBSCRIPTION : subscribes
    AUTHOR_PROFILE ||--o{ SUBSCRIPTION : is_followed_by

    AUTHOR_PROFILE ||--o{ BOOK : writes
    BOOK ||--o{ CHAPTER : contains

    BOOK ||--o{ BOOK_CATEGORY : classified_as
    CATEGORY ||--o{ BOOK_CATEGORY : groups

    PROFILES ||--o{ PURCHASE : makes
    BOOK ||--o{ PURCHASE : target_book
    CHAPTER ||--o{ PURCHASE : target_chapter

    PROFILES ||--o{ READING_PROGRESS : tracks
    BOOK ||--o{ READING_PROGRESS : progress_on
    CHAPTER ||--o{ READING_PROGRESS : optional_chapter

    PROFILES ||--o{ REVIEW : writes
    BOOK ||--o{ REVIEW : receives

    AUTH_USERS {
        uuid id PK
        string email UK
        string encrypted_password
        datetime created_at
        string raw_user_meta_data
    }

    PROFILES {
        uuid id PK_FK
        string name
        string email
        enum role
        string image
        datetime created_at
        datetime updated_at
    }

    AUTHOR_PROFILE {
        uuid id PK
        uuid user_id FK_UK
        string pen_name
        string bio
        string avatar_url
        jsonb social_links
        boolean is_verified
        datetime created_at
        datetime updated_at
    }

    BOOK {
        uuid id PK
        uuid author_id FK
        string title
        string slug UK
        string description
        string cover_image_url
        enum format_type
        enum premium_mode
        boolean is_published
        boolean is_premium
        int book_price_cents
        string pdf_file_url
        datetime published_at
        datetime created_at
        datetime updated_at
    }

    CHAPTER {
        uuid id PK
        uuid book_id FK
        string title
        string slug
        int chapter_order
        text content_markdown
        string pdf_file_url
        boolean is_published
        boolean is_free_preview
        boolean is_premium
        int chapter_price_cents
        datetime created_at
        datetime updated_at
    }

    CATEGORY {
        uuid id PK
        string name UK
        string slug UK
        string description
        datetime created_at
        datetime updated_at
    }

    BOOK_CATEGORY {
        uuid book_id FK_PK
        uuid category_id FK_PK
        datetime created_at
    }

    SUBSCRIPTION {
        uuid id PK
        uuid subscriber_id FK
        uuid author_id FK
        datetime created_at
    }

    PURCHASE {
        uuid id PK
        uuid user_id FK
        enum target_type
        uuid book_id FK
        uuid chapter_id FK
        int amount_cents
        enum status
        string currency
        datetime created_at
        datetime updated_at
    }

    READING_PROGRESS {
        uuid id PK
        uuid user_id FK
        uuid book_id FK
        uuid chapter_id FK
        float percent
        jsonb position
        datetime last_read_at
        datetime created_at
        datetime updated_at
    }

    REVIEW {
        uuid id PK
        uuid user_id FK
        uuid book_id FK
        int rating
        string title
        text content
        boolean is_visible
        datetime created_at
        datetime updated_at
    }
```

---

## 4.2 Mô tả chi tiết các bảng

> Kiểu dữ liệu theo PostgreSQL chuẩn triển khai với Supabase. Bảng `auth.users` do Supabase Auth quản lý tự động, không cần tạo thủ công. Bảng `profiles` là bảng custom liên kết 1-1 với `auth.users`.

## Bảng `profiles` (mở rộng auth.users)

| Cột | Kiểu PostgreSQL | Constraints | Mô tả |
|---|---|---|---|
| id | UUID | PK, FK → auth.users(id), NOT NULL | Liên kết 1-1 với auth.users |
| name | VARCHAR(120) | NOT NULL | Tên hiển thị |
| email | VARCHAR(255) | NOT NULL | Email (đồng bộ từ auth.users) |
| role | VARCHAR(20) | NOT NULL, DEFAULT 'READER' | Vai trò hệ thống |
| image | TEXT | NULL | Ảnh đại diện |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày tạo |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày cập nhật |

## Bảng `author_profiles`

| Cột | Kiểu PostgreSQL | Constraints | Mô tả |
|---|---|---|---|
| id | UUID | PK, DEFAULT gen_random_uuid() | Định danh hồ sơ tác giả |
| user_id | UUID | FK → profiles(id), UNIQUE, NOT NULL | Liên kết 1-1 với profiles |
| pen_name | VARCHAR(150) | NOT NULL | Bút danh |
| bio | TEXT | NULL | Tiểu sử |
| avatar_url | TEXT | NULL | Ảnh tác giả |
| social_links | JSONB | NULL | Link mạng xã hội |
| is_verified | BOOLEAN | NOT NULL, DEFAULT false | Trạng thái xác thực |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày tạo |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày cập nhật |

## Bảng `books`

| Cột | Kiểu PostgreSQL | Constraints | Mô tả |
|---|---|---|---|
| id | UUID | PK, DEFAULT gen_random_uuid() | Định danh sách |
| author_id | UUID | FK → author_profiles(id), NOT NULL | Tác giả |
| title | VARCHAR(255) | NOT NULL | Tên sách |
| slug | VARCHAR(255) | UNIQUE, NOT NULL | Slug SEO |
| description | TEXT | NULL | Mô tả |
| cover_image_url | TEXT | NULL | Ảnh bìa (Supabase Storage) |
| format_type | VARCHAR(20) | NOT NULL, DEFAULT 'MARKDOWN' | Định dạng: PDF/MARKDOWN/MIXED |
| premium_mode | VARCHAR(30) | NOT NULL, DEFAULT 'FREE' | Cơ chế: FREE/BOOK_PREMIUM/CHAPTER_PREMIUM |
| is_published | BOOLEAN | NOT NULL, DEFAULT false | Trạng thái xuất bản |
| is_premium | BOOLEAN | NOT NULL, DEFAULT false | Cờ premium tổng quát |
| book_price_cents | INTEGER | NULL | Giá sách (cent) |
| pdf_file_url | TEXT | NULL | URL PDF toàn sách (Supabase Storage) |
| published_at | TIMESTAMPTZ | NULL | Thời điểm xuất bản |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày tạo |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày cập nhật |

## Bảng `chapters`

| Cột | Kiểu PostgreSQL | Constraints | Mô tả |
|---|---|---|---|
| id | UUID | PK, DEFAULT gen_random_uuid() | Định danh chương |
| book_id | UUID | FK → books(id), NOT NULL | Thuộc sách nào |
| title | VARCHAR(255) | NOT NULL | Tên chương |
| slug | VARCHAR(255) | NOT NULL | Slug trong phạm vi sách |
| chapter_order | INTEGER | NOT NULL | Thứ tự chương |
| content_markdown | TEXT | NULL | Nội dung Markdown |
| pdf_file_url | TEXT | NULL | URL file PDF chương |
| is_published | BOOLEAN | NOT NULL, DEFAULT false | Trạng thái publish |
| is_free_preview | BOOLEAN | NOT NULL, DEFAULT false | Có cho preview free |
| is_premium | BOOLEAN | NOT NULL, DEFAULT false | Cờ premium của chương |
| chapter_price_cents | INTEGER | NULL | Giá chương (cent) |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày tạo |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày cập nhật |

## Bảng `categories`

| Cột | Kiểu PostgreSQL | Constraints | Mô tả |
|---|---|---|---|
| id | UUID | PK, DEFAULT gen_random_uuid() | Định danh danh mục |
| name | VARCHAR(120) | UNIQUE, NOT NULL | Tên danh mục |
| slug | VARCHAR(140) | UNIQUE, NOT NULL | Slug SEO |
| description | TEXT | NULL | Mô tả |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày tạo |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày cập nhật |

## Bảng `book_categories` (junction table)

| Cột | Kiểu PostgreSQL | Constraints | Mô tả |
|---|---|---|---|
| book_id | UUID | PK(FK), FK → books(id), NOT NULL | ID sách |
| category_id | UUID | PK(FK), FK → categories(id), NOT NULL | ID danh mục |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày gán |

## Bảng `subscriptions`

| Cột | Kiểu PostgreSQL | Constraints | Mô tả |
|---|---|---|---|
| id | UUID | PK, DEFAULT gen_random_uuid() | Định danh subscription |
| subscriber_id | UUID | FK → profiles(id), NOT NULL | Người theo dõi |
| author_id | UUID | FK → author_profiles(id), NOT NULL | Tác giả được theo dõi |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày theo dõi |

## Bảng `purchases`

| Cột | Kiểu PostgreSQL | Constraints | Mô tả |
|---|---|---|---|
| id | UUID | PK, DEFAULT gen_random_uuid() | Định danh giao dịch |
| user_id | UUID | FK → profiles(id), NOT NULL | Người mua |
| target_type | VARCHAR(20) | NOT NULL | BOOK hoặc CHAPTER |
| book_id | UUID | FK → books(id), NULL | Mục tiêu sách |
| chapter_id | UUID | FK → chapters(id), NULL | Mục tiêu chương |
| amount_cents | INTEGER | NOT NULL | Số tiền (cent) |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'PENDING' | Trạng thái: PENDING/COMPLETED/FAILED/REFUNDED |
| currency | VARCHAR(10) | NOT NULL, DEFAULT 'VND' | Đơn vị tiền tệ |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày tạo giao dịch |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày cập nhật |

## Bảng `reading_progress`

| Cột | Kiểu PostgreSQL | Constraints | Mô tả |
|---|---|---|---|
| id | UUID | PK, DEFAULT gen_random_uuid() | Định danh tiến độ đọc |
| user_id | UUID | FK → profiles(id), NOT NULL | Người đọc |
| book_id | UUID | FK → books(id), NOT NULL | Sách |
| chapter_id | UUID | FK → chapters(id), NULL | Chương (nếu theo chương) |
| percent | DOUBLE PRECISION | NOT NULL, DEFAULT 0 | % hoàn thành (0-100) |
| position | JSONB | NULL | Vị trí đọc chi tiết |
| last_read_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Lần đọc gần nhất |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày tạo |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày cập nhật |

## Bảng `reviews`

| Cột | Kiểu PostgreSQL | Constraints | Mô tả |
|---|---|---|---|
| id | UUID | PK, DEFAULT gen_random_uuid() | Định danh review |
| user_id | UUID | FK → profiles(id), NOT NULL | Người đánh giá |
| book_id | UUID | FK → books(id), NOT NULL | Sách được đánh giá |
| rating | SMALLINT | NOT NULL | Điểm 1-5 |
| title | VARCHAR(255) | NULL | Tiêu đề nhận xét |
| content | TEXT | NOT NULL | Nội dung nhận xét |
| is_visible | BOOLEAN | NOT NULL, DEFAULT true | Có hiển thị công khai không |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày tạo |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Ngày cập nhật |

---

## 4.3 SQL Schema (Supabase Migration)

> Bảng `auth.users` do Supabase Auth quản lý tự động — không cần tạo thủ công. Các bảng `Account`, `Session`, `VerificationToken` của NextAuth **không cần nữa** vì Supabase Auth đã xử lý hoàn toàn.

```sql
-- ===========================================
-- Supabase Migration: Book Library Schema
-- ===========================================

-- 1. Custom Types (Enums)
CREATE TYPE user_role AS ENUM ('ADMIN', 'AUTHOR', 'READER');
CREATE TYPE format_type AS ENUM ('PDF', 'MARKDOWN', 'MIXED');
CREATE TYPE premium_mode AS ENUM ('FREE', 'BOOK_PREMIUM', 'CHAPTER_PREMIUM');
CREATE TYPE purchase_target_type AS ENUM ('BOOK', 'CHAPTER');
CREATE TYPE purchase_status AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED');

-- 2. Profiles (mở rộng auth.users)
CREATE TABLE profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name       VARCHAR(120) NOT NULL,
  email      VARCHAR(255) NOT NULL,
  role       user_role NOT NULL DEFAULT 'READER',
  image      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_profiles_role ON profiles(role);

-- Tự động tạo profile khi user đăng ký
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 3. Author Profiles
CREATE TABLE author_profiles (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  pen_name     VARCHAR(150) NOT NULL,
  bio          TEXT,
  avatar_url   TEXT,
  social_links JSONB,
  is_verified  BOOLEAN NOT NULL DEFAULT false,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_author_profiles_pen_name ON author_profiles(pen_name);
CREATE INDEX idx_author_profiles_verified ON author_profiles(is_verified);

-- 4. Books
CREATE TABLE books (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id        UUID NOT NULL REFERENCES author_profiles(id) ON DELETE RESTRICT,
  title            VARCHAR(255) NOT NULL,
  slug             VARCHAR(255) UNIQUE NOT NULL,
  description      TEXT,
  cover_image_url  TEXT,
  format_type      format_type NOT NULL DEFAULT 'MARKDOWN',
  premium_mode     premium_mode NOT NULL DEFAULT 'FREE',
  is_published     BOOLEAN NOT NULL DEFAULT false,
  is_premium       BOOLEAN NOT NULL DEFAULT false,
  book_price_cents INTEGER,
  pdf_file_url     TEXT,
  published_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_books_author ON books(author_id);
CREATE INDEX idx_books_published ON books(is_published);
CREATE INDEX idx_books_premium_mode ON books(premium_mode);
CREATE INDEX idx_books_published_at ON books(published_at);

-- 5. Chapters
CREATE TABLE chapters (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id             UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  title               VARCHAR(255) NOT NULL,
  slug                VARCHAR(255) NOT NULL,
  chapter_order       INTEGER NOT NULL,
  content_markdown    TEXT,
  pdf_file_url        TEXT,
  is_published        BOOLEAN NOT NULL DEFAULT false,
  is_free_preview     BOOLEAN NOT NULL DEFAULT false,
  is_premium          BOOLEAN NOT NULL DEFAULT false,
  chapter_price_cents INTEGER,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (book_id, slug),
  UNIQUE (book_id, chapter_order)
);
CREATE INDEX idx_chapters_book_published ON chapters(book_id, is_published);

-- 6. Categories
CREATE TABLE categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(120) UNIQUE NOT NULL,
  slug        VARCHAR(140) UNIQUE NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Book ↔ Category (junction)
CREATE TABLE book_categories (
  book_id     UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (book_id, category_id)
);
CREATE INDEX idx_book_categories_cat ON book_categories(category_id);

-- 8. Subscriptions
CREATE TABLE subscriptions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscriber_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  author_id     UUID NOT NULL REFERENCES author_profiles(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (subscriber_id, author_id)
);
CREATE INDEX idx_subscriptions_author ON subscriptions(author_id);

-- 9. Purchases
CREATE TABLE purchases (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  target_type  purchase_target_type NOT NULL,
  book_id      UUID REFERENCES books(id) ON DELETE SET NULL,
  chapter_id   UUID REFERENCES chapters(id) ON DELETE SET NULL,
  amount_cents INTEGER NOT NULL,
  status       purchase_status NOT NULL DEFAULT 'PENDING',
  currency     VARCHAR(10) NOT NULL DEFAULT 'VND',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_purchases_user_status ON purchases(user_id, status);
CREATE INDEX idx_purchases_book ON purchases(book_id);
CREATE INDEX idx_purchases_chapter ON purchases(chapter_id);

-- 10. Reading Progress
CREATE TABLE reading_progress (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  book_id     UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  chapter_id  UUID REFERENCES chapters(id) ON DELETE SET NULL,
  percent     DOUBLE PRECISION NOT NULL DEFAULT 0,
  position    JSONB,
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, book_id, chapter_id)
);
CREATE INDEX idx_reading_progress_user ON reading_progress(user_id, last_read_at);
CREATE INDEX idx_reading_progress_book ON reading_progress(book_id);

-- 11. Reviews
CREATE TABLE reviews (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  book_id    UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  rating     SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title      VARCHAR(255),
  content    TEXT NOT NULL,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, book_id)
);
CREATE INDEX idx_reviews_book_visible ON reviews(book_id, is_visible);
CREATE INDEX idx_reviews_rating ON reviews(rating);

-- 12. Row Level Security (RLS) cơ bản
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE books ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Ví dụ policy: User chỉ đọc/sửa profile của mình
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Ví dụ policy: Sách đã publish thì ai cũng đọc được
CREATE POLICY "Published books are viewable by everyone"
  ON books FOR SELECT
  USING (is_published = true);
```

---

## 4.4 Giải thích quan hệ giữa các bảng

### Quan hệ 1-1
1. **auth.users (1) — (1) profiles**
   - Mỗi user đăng ký qua Supabase Auth tự động có 1 profile (trigger `on_auth_user_created`).
   - `profiles.id` là PK đồng thời FK → `auth.users(id)`.
2. **profiles (1) — (0..1) author_profiles**
   - Một user có thể có hoặc không có hồ sơ tác giả.
   - `author_profiles.user_id` là FK đồng thời UNIQUE.

### Quan hệ 1-N
1. **author_profiles (1) — (N) books**: một tác giả viết nhiều sách.
2. **books (1) — (N) chapters**: một sách có nhiều chương.
3. **profiles (1) — (N) purchases**: một người dùng có nhiều giao dịch.
4. **profiles (1) — (N) reviews**: một người dùng có thể review nhiều sách (mỗi sách tối đa 1 review).
5. **books (1) — (N) reviews**: một sách nhận nhiều review.
6. **profiles (1) — (N) reading_progress**: một người dùng có nhiều bản ghi tiến độ.
7. **books (1) — (N) reading_progress**: một sách có nhiều tiến độ đọc của các user.
8. **profiles (1) — (N) subscriptions** (vai trò subscriber): một user theo dõi nhiều tác giả.
9. **author_profiles (1) — (N) subscriptions**: một tác giả có nhiều subscriber.

### Quan hệ N-N
1. **books (N) — (N) categories** qua **book_categories**.
   - Cho phép một sách thuộc nhiều danh mục.
   - Một danh mục chứa nhiều sách.

### Quan hệ tùy chọn theo nghiệp vụ
1. **purchases** liên kết **books hoặc chapters** theo `target_type`:
   - Nếu `target_type = BOOK` thì `book_id` có giá trị, `chapter_id` null.
   - Nếu `target_type = CHAPTER` thì `chapter_id` có giá trị (có thể suy ra book qua chapters).
   - Rule này nên kiểm soát ở tầng service/business logic.

---

## 5. Sơ đồ hoạt động (Activity Diagram)

## 5.1 Luồng đọc sách online

```mermaid
flowchart TD
    A([User mở trang sách/chapter]) --> B[Hệ thống tải metadata sách/chapter]
    B --> C{Sách/chương đã publish?}
    C -- Không --> X1[Thông báo không khả dụng / 404] --> Z([Kết thúc])
    C -- Có --> D{Nội dung có premium?}
    D -- Không --> E[Hiển thị nội dung đọc]
    D -- Có --> F{User đã đăng nhập?}
    F -- Không --> G[Hiển thị paywall + yêu cầu đăng nhập]
    F -- Có --> H{Đã mua hoặc được free preview?}
    H -- Không --> I[Hiển thị paywall + nút Mua ngay]
    H -- Có --> E
    E --> J[Cập nhật reading_progress: percent/position/last_read_at]
    J --> K[Hiển thị gợi ý chương tiếp theo]
    K --> Z
    G --> Z
    I --> Z
```

## 5.2 Luồng mua sách/chapter premium

```mermaid
flowchart TD
    A([Reader chọn mua sách/chapter]) --> B{Đã đăng nhập?}
    B -- Không --> X1[Chuyển đến trang đăng nhập] --> Z([Kết thúc])
    B -- Có --> C[Kiểm tra đã sở hữu nội dung chưa]
    C --> D{Đã sở hữu?}
    D -- Có --> E[Mở khóa ngay, chuyển tới trang đọc] --> Z
    D -- Không --> F[Tạo purchases trạng thái PENDING]
    F --> G[Chuyển sang Payment Gateway]
    G --> H{Kết quả thanh toán}
    H -- Thành công --> I[Nhận callback hợp lệ]
    I --> J[Cập nhật purchases = COMPLETED]
    J --> K[Mở khóa nội dung premium]
    K --> L[Điều hướng về trang đọc]
    L --> Z
    H -- Thất bại --> M[Cập nhật purchases = FAILED]
    M --> N[Thông báo thanh toán thất bại]
    N --> Z
    H -- Hoàn tiền --> O[Cập nhật purchases = REFUNDED]
    O --> P[Thu hồi quyền theo chính sách]
    P --> Z
```

---

## 6. Ghi chú thiết kế & mở rộng

1. **Bảo mật**
   - Xác thực và quản lý session hoàn toàn do **Supabase Auth** xử lý (hỗ trợ email/password, OAuth, Magic Link).
   - Kiểm tra quyền truy cập dữ liệu bằng **Row Level Security (RLS)** tại tầng database — kết hợp middleware phía Next.js cho route protection.
   - Xác thực callback thanh toán bằng chữ ký số.

2. **Hiệu năng**
   - Thêm index cho trường truy vấn nhiều (slug, is_published, user_id, created_at...).
   - Cache danh sách sách nổi bật và metadata danh mục.
   - Sử dụng **Supabase Realtime** (nếu cần) cho tính năng live update.

3. **Tính nhất quán nghiệp vụ**
   - Rule purchases theo `target_type` kiểm soát ở service layer.
   - Đồng bộ `books.is_premium` với `premium_mode` để tối ưu query hiển thị.

4. **Khả năng mở rộng**
   - Có thể thêm bảng `payment_transactions` chi tiết tích hợp cổng thanh toán.
   - Có thể thêm `notifications` để gửi thông báo sách mới cho subscriber.
   - **Supabase Storage** quản lý ảnh bìa và file PDF — dễ dàng mở rộng bucket và access control.

---

## 7. Kết luận

Thiết kế trên đáp ứng đầy đủ các yêu cầu của hệ thống thư viện e-book hiện đại: quản lý nội dung linh hoạt (PDF/Markdown), kiểm soát truy cập premium theo sách/chương, hỗ trợ tương tác tác giả-người đọc, và tích hợp xác thực chuẩn **Supabase Auth** với **Supabase PostgreSQL**. Cấu trúc dữ liệu đã chuẩn hóa với UUID, snake_case, RLS policies, và sẵn sàng mở rộng trong giai đoạn phát triển tiếp theo.

