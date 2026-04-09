## PHẦN 1: LÝ THUYẾT VÀ TÌNH HUỐNG

**Câu 1: Trình bày khái niệm và vai trò HTML, CSS, JavaScript. Ví dụ minh họa.**
- **HTML (HyperText Markup Language)**: Đóng vai trò là "bộ xương", tạo ra cấu trúc nội dung và các thành phần giao diện (như tiêu đề, đoạn văn, nút bấm) cho trang web.
- **CSS (Cascading Style Sheets)**: Giống như "lớp sơn", chuyên làm nhiệm vụ định dạng, trang trí màu sắc, căn chỉnh bố cục để trang web đẹp mắt và dễ nhìn.
- **JavaScript (JS)**: Đóng vai trò là "khối óc", giúp xử lý logic, tạo các hiệu ứng tương tác động trên trang (như click chuột, popup, tính toán) mà không cần phải tải lại nguyên trang.
- **Ví dụ minh họa**: Khi làm Form Đăng ký. HTML sinh ra một nút bấm có chữ "Đăng Ký". CSS sẽ biến nút đó thành màu xanh lam, có góc bo tròn. Cuối cùng, JavaScript sẽ bắt sự kiện người dùng bấm vào nút đó, nó sẽ đếm số ký tự ở ô mật khẩu, nếu trống hoặc quá ngắn nó sẽ bật một cái popup cảnh báo đỏ trên màn hình mà chưa cần submit form.

**Câu 2: Phân biệt lập trình Client-side và Server-side. Nêu vai trò JSP, JDBC. Tại sao cần kiểm tra dữ liệu cả 2 phía?**
- **Phân biệt**:
  - **Client-side**: Mã nguồn (HTML, CSS, JS) chạy trực tiếp trên trình duyệt của người dùng để hiển thị giao diện và các tương tác nhanh nhẹ. 
  - **Server-side**: Mã nguồn (như Java, Nodejs) chạy giấu mặt trên máy chủ. Nhiệm vụ là lo bảo mật, phân tích nghiệp vụ lõi (business logic) và kết nối cơ sở dữ liệu.
- **Vai trò của JSP và JDBC**: 
  - JSP giúp tạo ra các website có nội dung thay đổi động (bằng cách lấy dữ liệu từ server rồi đổ khuôn tự động thành HTML) thay vì chỉ là các trang web tĩnh đơn điệu gõ tay.
  - JDBC đóng vai trò là "chiếc cầu nối" (API) để ứng dụng Java có thể giao tiếp, lôi dữ liệu ra móc tóm vào Hệ quản trị CSDL như MySQL, SQL Server.
- **Tại sao cần kiểm tra dữ liệu (validate) ở cả 2 nơi?**:
  - Tại **Client**: Giúp báo lỗi người dùng ngay tại chỗ (kiểu sai định dạng email, mật khẩu ngắn) cho trải nghiệm người dùng (UX) chóp nháp hơn, và giảm gánh nặng nhồi rác vào server gây tắc nghẽn.
  - Tại **Server**: Bắt buộc phải có vì hacker hoàn toàn có thể dùng tool (như Postman) chặn và độ dữ liệu gửi gửi lách qua mặt Client. Validation ở Server là chốt chặn an ninh kiên cố cuối bảo vệ toàn vẹn dữ liệu.

**Câu 3: So sánh Spring MVC và Struts. Lựa chọn framework cho dự án mới?**
- **So sánh khái quát**:
  - **Cấu hình**: Struts khá lạc hậu, nặng nề việc quản lý file XML (`struts-config.xml`), luồng định tuyến rườm rà. Ngược lại, Spring MVC cực kỳ linh hoạt và nhàn nhã nhờ config bằng các Annotation (như `@Controller`, `@RequestMapping`), cấu trúc tách biệt rõ ràng nhờ Dependency Injection.
  - **Kiến trúc MVC**: Spring MVC trỏ chức năng tới tận các method ở hàm xử lý linh hoạt, Struts thì bị trói buộc quanh các lớp đối tượng Action cố định cồng kềnh.
- **Lựa chọn của em**: Dự án mới nhất định em sẽ chọn **Spring MVC** (đoán chừng tiến lên tới Spring Boot). Lý do là vì thời gian setup cực ngắn, code nhìn nhàn, không dính líu đến mớ bòng bong XML. Bên cạnh đó, Spring có đội ngũ hỗ trợ bá đạo, cộng đồng đông nghẹt và nhỡ có làm hệ thống bảo mật thì lấy thêm module Spring Security áp vào cứ phải gọi là tuyệt vời.

**Câu 4: Các bước kết nối SQL Server bằng JDBC. Bước nào bảo mật quan trọng nhất?**
- **Các bước cơ bản**:
  1. Khởi nạp Driver kết nối (vd: `Class.forName("com.microsoft.sqlserver.jdbc.SQLServerDriver")`).
  2. Tạo liên kết qua `DriverManager.getConnection()` kèm theo URL CSDL, username, pass.
  3. Dựng đối tượng truyền câu lệnh truy vấn: `Statement` hoặc `PreparedStatement`.
  4. Thực thi lệnh (`executeUpdate` cho Thêm/Sửa/Xóa, hay `executeQuery` cho Xem).
  5. Xử lý tập kết quả từ CSDL quăng về `ResultSet`.
  6. Sạch sẽ thì gọi hàm `close()` đóng kết nối lại.
- **Bước quan trọng nhất cho an toàn bảo mật**: Nằm ở bước số 3. Đó là phải dùng **`PreparedStatement`** thay thế hoàn toàn cho `Statement`.
- **Giải thích**: SQL Injection là trò tấn công cấy mã lạ qua các form dữ liệu. `PreparedStatement` làm chặt chẽ việc này bằng cách biên dịch thô các đoạn SQL trước trên nền Database Engine. Tham số `?` nhét từ người dùng lúc này chỉ được máy tính coi như chuỗi văn bản thuần vô hại, không thể nảy sinh lệnh bậy bạ phá sập CSDL.

**Câu 5: Luồng xử lý Đăng nhập web bằng JSP/Servlet.**
- **Mô tả luồng xử lý**:
  1. User tiến hành gõ Tên tài khoản, Mật khẩu vào Form Login trên màn hình HTML/JSP rồi ấn Submit (POST Request truyền đi).
  2. Servlet (giả sử tên `LoginServlet`) phía máy chủ nhảy ra đón lấy cái POST này.
  3. Bên trong hàm `doPost`, Servlet rổ dữ liệu bằng phương thức `request.getParameter("username")`
  4. Servlet đẩy chùm dữ liệu này xuống phần thao tác Java Data (DAO class) có nhúng JDBC. DAO bắt đầu đối chiếu `SELECT * FROM Users WHERE username=? AND pass=?`.
  5. Kết quả trích xuất cùa DAO rơi về 2 nhánh sau:
     - **Nếu tìm ra user ĐÚNG:** Đạt chứng thực! Lập tức cấp mới Session ảo (`request.getSession()`), nhét thông tin user hợp lệ vào túi này (`session.setAttribute("user", ...)`). Bật redirect điều trang đẩy user vào ngay Dashboard/Khu Quản Trị Hệ Thống.
     - **Nếu hụt user SAI:** Bọc một lời phàn nàn `request.setAttribute("error", "Đăng nhập xịt!")`. Quăng (Forward) user lại đúng giao diện LoginForm để thử lại lần 2 bằng tính năng `RequestDispatcher`.
- **Bổ sung Sơ đồ khối (Mô phỏng):**
  [Trình duyệt hiện giao diện Login] ---> (User ấn nút Submit) 
  ---> [Gửi HttpPOST] ---> [LoginServlet: Lấy Params]
  ---> [JDBC chọc Database: Kiểm chứng username/password] 
  ---> Database trả tín hiệu {TRUE / FALSE}?
     |---> (YES): [Cấp Session] ---> [Chuyển trang Home quản trị]
     |---> (NO):  [Gắn chuỗi Error] ---> [RequestDispatcher trả ngược lại Login.jsp]
