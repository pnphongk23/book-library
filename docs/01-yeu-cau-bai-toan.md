# TÀI LIỆU YÊU CẦU BÀI TOÁN
## Đề tài: Hệ thống quản lý thư viện sách e-book hiện đại

---

## 1. Giới thiệu đề tài

### 1.1. Lý do chọn đề tài
Trong bối cảnh chuyển đổi số hiện nay, thói quen đọc sách điện tử (e-book) đang phát triển mạnh nhờ các ưu điểm như tiện lợi, truy cập mọi lúc mọi nơi và tiết kiệm chi phí in ấn. Tuy nhiên, nhiều nền tảng hiện tại còn tồn tại các hạn chế như:
- Trải nghiệm đọc chưa đồng nhất giữa nhiều định dạng (PDF, Markdown, EPUB...)
- Công cụ quản trị nội dung chưa tối ưu cho quản trị viên và tác giả
- Chưa hỗ trợ linh hoạt mô hình nội dung miễn phí và trả phí (premium theo chương hoặc theo sách)
- Cơ chế tương tác giữa độc giả và tác giả còn hạn chế

Vì vậy, đề tài **Hệ thống quản lý thư viện sách e-book hiện đại** được lựa chọn nhằm xây dựng một nền tảng web có khả năng quản trị tập trung, trải nghiệm đọc tốt và hỗ trợ mô hình kinh doanh nội dung số thực tế.

### 1.2. Mục tiêu đề tài
- Xây dựng hệ thống web gồm 2 phần chính: **Admin** và **Client**.
- Hỗ trợ quản lý thư viện e-book với nhiều vai trò: Quản trị viên, Tác giả, Độc giả, Khách.
- Cung cấp chức năng đọc sách trực tuyến cho định dạng **PDF** và **Markdown**.
- Triển khai mô hình **premium**: mua theo chương (chapter) hoặc theo sách (book).
- Tạo trải nghiệm giao diện hiện đại theo phong cách **Modern Dark Theme**.
- Áp dụng stack công nghệ phù hợp với xu hướng phát triển web hiện đại: **Next.js 15, TypeScript, Tailwind CSS, Supabase (PostgreSQL, Auth, Storage)**.

### 1.3. Phạm vi đề tài
**Trong phạm vi triển khai:**
- Quản lý người dùng và phân quyền theo vai trò.
- Quản lý sách, tác giả, danh mục, chapter.
- Upload và lưu trữ nội dung sách PDF/Markdown.
- Đọc sách trực tuyến, tìm kiếm, đánh giá, theo dõi tác giả.
- Thanh toán nội dung premium ở mức mô phỏng hoặc tích hợp cổng thanh toán cơ bản.
- Dashboard thống kê cơ bản cho Admin và Author.

**Ngoài phạm vi (phiên bản đồ án):**
- AI gợi ý sách nâng cao theo hành vi thời gian thực.
- Hạ tầng phân tán quy mô lớn (microservices toàn diện).
- DRM chuyên sâu cấp doanh nghiệp.

---

## 2. Đặt vấn đề

### 2.1. Thực trạng
Thị trường e-book đang tăng trưởng nhanh, nhưng các hệ thống hiện có thường gặp các vấn đề:
1. Quản lý nội dung phân tán, thiếu công cụ thống nhất cho quản trị và tác giả.
2. Chưa tối ưu cho đa định dạng nội dung, gây khó khăn khi đọc trên nhiều thiết bị.
3. Tính năng cộng đồng còn đơn giản, độc giả khó kết nối với tác giả yêu thích.
4. Mô hình trả phí chưa linh hoạt, chủ yếu bán trọn bộ, chưa phù hợp nhiều nhóm người dùng.
5. Một số hệ thống có giao diện cũ, thiếu tối ưu UX/UI, đặc biệt trên di động.

### 2.2. Giải pháp đề xuất
Đề xuất xây dựng một hệ thống thư viện e-book hiện đại với các định hướng:
- Kiến trúc web fullstack sử dụng Next.js, TypeScript, Supabase (PostgreSQL, Auth, Storage).
- Phân quyền rõ ràng theo vai trò: Admin, Author, Reader, Guest.
- Hỗ trợ nội dung miễn phí và premium linh hoạt (book/chapter).
- Cung cấp công cụ quản trị nội dung đầy đủ: CRUD sách, danh mục, chapter, người dùng.
- Trải nghiệm đọc online mượt mà cho PDF và Markdown, tương thích đa thiết bị.
- Giao diện hiện đại, nhất quán với phong cách Dark Theme.

---

## 3. Yêu cầu chức năng (Functional Requirements)

> Quy ước mức ưu tiên:
> - **Cao**: Bắt buộc trong phiên bản chính
> - **Trung bình**: Nên có trong phiên bản chính hoặc mở rộng gần
> - **Thấp**: Có thể triển khai ở giai đoạn nâng cấp

### 3.1. Nhóm chức năng Admin

| Mã số | Tên chức năng | Mô tả | Actor | Ưu tiên |
|---|---|---|---|---|
| FR-001 | Đăng nhập quản trị | Admin đăng nhập vào trang quản trị với thông tin hợp lệ | Admin | Cao |
| FR-002 | Quản lý sách (CRUD) | Tạo, xem, cập nhật, xóa thông tin sách trong hệ thống | Admin | Cao |
| FR-003 | Quản lý danh mục (CRUD) | Quản lý các danh mục/thể loại sách | Admin | Cao |
| FR-004 | Quản lý người dùng (CRUD) | Xem danh sách, cập nhật trạng thái, khóa/mở tài khoản | Admin | Cao |
| FR-005 | Quản lý tác giả (CRUD) | Tạo/sửa/xóa hồ sơ tác giả, liên kết tác giả với sách | Admin | Cao |
| FR-006 | Upload file sách PDF | Tải lên file PDF và liên kết với sách tương ứng | Admin | Cao |
| FR-007 | Upload nội dung Markdown | Tải lên nội dung/chapter dạng Markdown | Admin | Cao |
| FR-008 | Duyệt nội dung sách | Kiểm tra và phê duyệt nội dung do tác giả gửi lên | Admin | Trung bình |
| FR-009 | Quản lý chapter | Tạo/sửa/xóa chapter, đánh dấu chapter miễn phí/trả phí | Admin | Cao |
| FR-010 | Xem thống kê hệ thống | Xem số liệu tổng quan: số sách, người dùng, lượt đọc, doanh thu | Admin | Trung bình |
| FR-011 | Tìm kiếm và lọc dữ liệu quản trị | Tìm kiếm/lọc sách, người dùng, tác giả trong trang Admin | Admin | Trung bình |
| FR-012 | Gán vai trò người dùng | Gán role Guest/Reader/Author/Admin theo chính sách hệ thống | Admin | Cao |

### 3.2. Nhóm chức năng Tác giả (Author)

| Mã số | Tên chức năng | Mô tả | Actor | Ưu tiên |
|---|---|---|---|---|
| FR-013 | Đăng ký hồ sơ tác giả | Người dùng đăng ký trở thành tác giả và tạo profile | Author | Cao |
| FR-014 | Cập nhật hồ sơ tác giả | Chỉnh sửa thông tin bio, ảnh đại diện, liên kết mạng xã hội | Author | Trung bình |
| FR-015 | Tạo sách mới | Tác giả tạo bản ghi sách của mình | Author | Cao |
| FR-016 | Quản lý sách cá nhân | Sửa/xóa/cập nhật trạng thái các sách thuộc sở hữu tác giả | Author | Cao |
| FR-017 | Upload nội dung sách | Upload PDF/Markdown cho sách do tác giả quản lý | Author | Cao |
| FR-018 | Quản lý chapter sách | Thêm/sửa/xóa chapter, cấu hình chapter free/premium | Author | Cao |
| FR-019 | Theo dõi thống kê sách cá nhân | Xem lượt đọc, lượt mua, đánh giá theo từng sách/chapter | Author | Trung bình |
| FR-020 | Gửi sách chờ duyệt | Gửi nội dung để Admin kiểm duyệt trước khi xuất bản | Author | Trung bình |

### 3.3. Nhóm chức năng Độc giả (Reader)

| Mã số | Tên chức năng | Mô tả | Actor | Ưu tiên |
|---|---|---|---|---|
| FR-021 | Đăng ký tài khoản | Tạo tài khoản Reader bằng email/mật khẩu | Reader | Cao |
| FR-022 | Đăng nhập/đăng xuất | Xác thực tài khoản và kết thúc phiên làm việc an toàn | Reader | Cao |
| FR-023 | Quản lý thông tin cá nhân | Cập nhật hồ sơ người dùng, đổi mật khẩu | Reader | Trung bình |
| FR-024 | Duyệt danh mục sách | Xem danh sách sách theo thể loại, tác giả, trạng thái | Reader | Cao |
| FR-025 | Tìm kiếm sách | Tìm kiếm theo tên sách, tác giả, từ khóa | Reader | Cao |
| FR-026 | Xem chi tiết sách | Xem mô tả, tác giả, đánh giá, số chapter, giá | Reader | Cao |
| FR-027 | Đọc sách online PDF | Đọc trực tuyến sách/chapter dạng PDF | Reader | Cao |
| FR-028 | Đọc sách online Markdown | Đọc trực tuyến sách/chapter dạng Markdown | Reader | Cao |
| FR-029 | Subscribe tác giả | Theo dõi tác giả để nhận cập nhật sách/chapter mới | Reader | Trung bình |
| FR-030 | Mua chapter premium | Thanh toán để mở khóa từng chapter trả phí | Reader | Cao |
| FR-031 | Mua sách premium | Thanh toán để mở toàn bộ nội dung trả phí của sách | Reader | Cao |
| FR-032 | Xem thư viện đã mua | Quản lý danh sách sách/chapter đã thanh toán | Reader | Cao |
| FR-033 | Xem lịch sử đọc | Lưu và hiển thị lịch sử, vị trí đọc gần nhất | Reader | Trung bình |
| FR-034 | Đánh giá và nhận xét sách | Chấm điểm, viết nhận xét sau khi đọc/mua | Reader | Trung bình |
| FR-035 | Quản lý danh sách yêu thích | Lưu sách yêu thích để truy cập nhanh | Reader | Thấp |

### 3.4. Nhóm chức năng Khách (Guest)

| Mã số | Tên chức năng | Mô tả | Actor | Ưu tiên |
|---|---|---|---|---|
| FR-036 | Duyệt danh sách sách công khai | Khách truy cập danh mục sách miễn phí/công khai | Guest | Cao |
| FR-037 | Xem chi tiết sách công khai | Xem thông tin sách và preview chapter miễn phí | Guest | Cao |
| FR-038 | Đọc chapter miễn phí | Đọc các chapter được đánh dấu miễn phí mà không cần đăng nhập | Guest | Cao |
| FR-039 | Đăng ký tài khoản từ Guest | Chuyển đổi từ khách sang Reader qua chức năng đăng ký | Guest | Cao |

---

## 4. Yêu cầu phi chức năng (Non-functional Requirements)

| Mã số | Nhóm | Yêu cầu | Mức ưu tiên |
|---|---|---|---|
| NFR-001 | Hiệu năng | Thời gian phản hồi cho thao tác đọc dữ liệu phổ biến ≤ 2 giây trong điều kiện tải trung bình | Cao |
| NFR-002 | Hiệu năng | Hỗ trợ tối thiểu 200 người dùng đồng thời trong môi trường đồ án/thử nghiệm | Trung bình |
| NFR-003 | Bảo mật | Mật khẩu người dùng phải được băm (hash) trước khi lưu vào CSDL | Cao |
| NFR-004 | Bảo mật | Áp dụng xác thực và phân quyền theo vai trò (RBAC) cho toàn hệ thống | Cao |
| NFR-005 | Bảo mật | Chống các lỗ hổng phổ biến: SQL Injection, XSS, CSRF ở mức cơ bản | Cao |
| NFR-006 | Tin cậy | Có cơ chế logging lỗi phía server để hỗ trợ debug và bảo trì | Trung bình |
| NFR-007 | Khả năng mở rộng | Thiết kế dữ liệu và module cho phép mở rộng thêm định dạng sách (ví dụ EPUB) trong tương lai | Trung bình |
| NFR-008 | Giao diện | Giao diện thống nhất theo **Modern Dark Theme**, đảm bảo tính thẩm mỹ và dễ sử dụng | Cao |
| NFR-009 | Tương thích thiết bị | Responsive trên desktop, tablet, mobile với trải nghiệm đọc ổn định | Cao |
| NFR-010 | Khả dụng | Đảm bảo thời gian hoạt động mục tiêu 99% trong môi trường triển khai thử nghiệm | Trung bình |
| NFR-011 | Bảo trì | Mã nguồn TypeScript có cấu trúc rõ ràng, dễ đọc, dễ tách module | Trung bình |
| NFR-012 | Cơ sở dữ liệu | Dữ liệu quản lý qua Supabase PostgreSQL, hỗ trợ migration nhất quán | Cao |

---

## 5. Các ràng buộc

### 5.1. Ràng buộc công nghệ
- Frontend và backend sử dụng nền tảng: **Next.js 15 + TypeScript**.
- Thiết kế giao diện bằng **Tailwind CSS**, định hướng dark mode hiện đại.
- Backend-as-a-Service: **Supabase** (Database, Auth, Storage).
- Cơ sở dữ liệu chính: **Supabase PostgreSQL** (managed).
- Định dạng sách hỗ trợ chính trong đồ án: **PDF** và **Markdown**.

### 5.2. Ràng buộc thời gian
- Thời gian thực hiện theo tiến độ học phần (khoảng 10–16 tuần tùy kế hoạch môn học).
- Ưu tiên hoàn thiện các chức năng cốt lõi (FR ưu tiên Cao) trước các chức năng nâng cao.

### 5.3. Ràng buộc tài nguyên
- Nhóm phát triển ở mức sinh viên (thường 2–5 thành viên), kinh nghiệm thực tế còn giới hạn.
- Hạ tầng triển khai thử nghiệm sử dụng tài nguyên vừa phải (VPS/Cloud gói cơ bản).
- Kinh phí hạn chế, ưu tiên công cụ mã nguồn mở hoặc gói miễn phí cho sinh viên.

---

## 6. Bảng tổng hợp Actors và quyền hạn

| Actor | Mô tả vai trò | Quyền hạn chính | Giới hạn |
|---|---|---|---|
| Admin | Quản trị toàn hệ thống | Quản lý sách, chapter, danh mục, tác giả, người dùng; duyệt xuất bản; xem thống kê hệ thống | Không tham gia luồng mua sách như Reader thông thường |
| Author | Người tạo nội dung sách | Quản lý profile tác giả; tạo và quản lý sách/chapter của mình; xem thống kê sách cá nhân | Chỉ thao tác trên tài nguyên thuộc quyền sở hữu; có thể cần duyệt từ Admin |
| Reader | Người dùng đã đăng ký | Duyệt/tìm kiếm/đọc sách; subscribe tác giả; mua chapter/sách premium; đánh giá sách; xem lịch sử đọc | Không có quyền quản trị hệ thống và không chỉnh sửa sách của người khác |
| Guest | Người truy cập chưa đăng nhập | Duyệt danh sách sách công khai; xem chi tiết; đọc chapter miễn phí; đăng ký tài khoản | Không mua premium, không đánh giá, không lưu lịch sử đọc cá nhân |

---

## Kết luận
Tài liệu yêu cầu bài toán trên xác định rõ phạm vi và chức năng cốt lõi của hệ thống quản lý thư viện e-book hiện đại. Với định hướng kiến trúc và công nghệ phù hợp năng lực sinh viên năm 3–4, đề tài có tính ứng dụng thực tế cao, đồng thời đủ chiều sâu để triển khai thành sản phẩm đồ án môn Lập trình Web hoàn chỉnh.