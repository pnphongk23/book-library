// generate-report.mjs — Tạo báo cáo thực hành DOCX cho project Book Library
// Chạy: node docs/generate-report.mjs

import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, PageNumber, PageBreak, TableOfContents, LevelFormat,
  ImageRun, TableLayoutType,
} from "docx";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import fs from "fs";

// ============== CONSTANTS ==============
const PAGE_A4 = { width: 11906, height: 16838 };
const MARGIN = { top: 1440, bottom: 1440, left: 1800, right: 1440 }; // 1in T/B, 1.25in L, 1in R
const CONTENT_WIDTH = PAGE_A4.width - MARGIN.left - MARGIN.right; // ~8666 DXA
const FONT = "Times New Roman";
const FONT_SIZE = 26; // 13pt
const LINE_SPACING = 360; // 1.5 line

// ============== HELPERS ==============
function heading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 200 },
    children: [new TextRun({ text, bold: true, font: FONT, size: 32 })], // 16pt
  });
}

function heading2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 160 },
    children: [new TextRun({ text, bold: true, font: FONT, size: 28 })], // 14pt
  });
}

function heading3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 200, after: 120 },
    children: [new TextRun({ text, bold: true, font: FONT, size: FONT_SIZE })],
  });
}

function para(text, opts = {}) {
  const runs = [];
  if (typeof text === "string") {
    runs.push(new TextRun({ text, font: FONT, size: FONT_SIZE, ...opts }));
  } else {
    runs.push(...text);
  }
  return new Paragraph({
    spacing: { after: 120, line: LINE_SPACING },
    alignment: opts.center ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
    indent: opts.noIndent ? undefined : { firstLine: 720 },
    children: runs,
  });
}

function bold(text) {
  return new TextRun({ text, bold: true, font: FONT, size: FONT_SIZE });
}

function run(text, opts = {}) {
  return new TextRun({ text, font: FONT, size: FONT_SIZE, ...opts });
}

function bullet(text) {
  return new Paragraph({
    spacing: { after: 80, line: LINE_SPACING },
    indent: { left: 720, hanging: 360 },
    children: [run(`\u2022 ${text}`)],
  });
}

function numberedItem(num, text) {
  return new Paragraph({
    spacing: { after: 80, line: LINE_SPACING },
    indent: { left: 720, hanging: 360 },
    children: [run(`(${num}) ${text}`)],
  });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

const border = { style: BorderStyle.SINGLE, size: 1, color: "000000" };
const borders = { top: border, bottom: border, left: border, right: border };
const cellMargins = { top: 60, bottom: 60, left: 100, right: 100 };

function cell(text, opts = {}) {
  const width = opts.width || undefined;
  const children = typeof text === "string"
    ? [new Paragraph({
        alignment: opts.center ? AlignmentType.CENTER : AlignmentType.LEFT,
        children: [new TextRun({ text, font: FONT, size: 24, bold: !!opts.bold })],
      })]
    : (Array.isArray(text) ? text : [text]);
  return new TableCell({
    borders,
    margins: cellMargins,
    width: width ? { size: width, type: WidthType.DXA } : undefined,
    shading: opts.header ? { fill: "D9E2F3", type: ShadingType.CLEAR } : undefined,
    children,
  });
}


// ============== TRANG BÌA ==============
function coverPage() {
  const center = AlignmentType.CENTER;
  const coverRun = (text, size, bold = false) =>
    new TextRun({ text, font: FONT, size, bold });

  return [
    new Paragraph({ alignment: center, spacing: { before: 600, after: 0 }, children: [coverRun("HỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG", 28, true)] }),
    new Paragraph({ alignment: center, spacing: { after: 0 }, children: [coverRun("KHOA CÔNG NGHỆ THÔNG TIN", 28, true)] }),
    new Paragraph({ alignment: center, spacing: { after: 200 }, children: [coverRun("──────────────────────────────", 24)] }),
    new Paragraph({ alignment: center, spacing: { before: 1200, after: 0 }, children: [coverRun("BÀI TẬP THỰC HÀNH", 36, true)] }),
    new Paragraph({ alignment: center, spacing: { after: 600 }, children: [coverRun("LẬP TRÌNH WEB", 36, true)] }),
    new Paragraph({ alignment: center, spacing: { before: 400, after: 800 }, children: [
      coverRun("Đề tài: ", 28, true),
      coverRun("Hệ thống quản lý thư viện sách e-book hiện đại", 28, true),
    ]}),
    new Paragraph({ alignment: center, spacing: { before: 800, after: 100 }, children: [coverRun("Nhóm thực hiện: Nhóm 01", 26, true)] }),
    new Paragraph({ alignment: center, children: [coverRun("Nguyễn Văn A", 26)] }),
    new Paragraph({ alignment: center, children: [coverRun("Nguyễn Văn B", 26)] }),
    new Paragraph({ alignment: center, children: [coverRun("Nguyễn Văn C", 26)] }),
    new Paragraph({ alignment: center, children: [coverRun("Nguyễn Văn D", 26)] }),
    new Paragraph({ alignment: center, spacing: { before: 600 }, children: [coverRun("Giảng viên hướng dẫn: ThS. Phạm Quang Hiếu", 26, true)] }),
    new Paragraph({ alignment: center, spacing: { before: 1600 }, children: [coverRun("Hà Nội, 2026", 26)] }),
    pageBreak(),
  ];
}

// ============== BẢNG PHÂN CÔNG ==============
function taskAssignmentPage() {
  const headerRow = new TableRow({
    children: [
      cell("STT", { width: 600, header: true, bold: true, center: true }),
      cell("Họ tên", { width: 2000, header: true, bold: true }),
      cell("Vai trò", { width: 2200, header: true, bold: true }),
      cell("Nhiệm vụ chi tiết", { width: 3866, header: true, bold: true }),
    ],
  });

  const members = [
    { name: "Nguyễn Văn A", role: "Giao diện người dùng", task: "Xây dựng các trang giao diện phía người dùng: trang chủ, trang duyệt sách, trang chi tiết sách, trang đọc sách trực tuyến (hỗ trợ PDF và Markdown). Thiết kế giao diện theo phong cách tối, tương thích nhiều kích thước màn hình." },
    { name: "Nguyễn Văn B", role: "Xử lý dữ liệu", task: "Xây dựng phần xử lý phía server: các chức năng thêm, sửa, xóa sách, chương và danh mục. Xây dựng tính năng tìm kiếm và phân trang. Thiết kế cơ sở dữ liệu PostgreSQL." },
    { name: "Nguyễn Văn C", role: "Tài khoản và thanh toán", task: "Xây dựng chức năng đăng ký, đăng nhập, phân quyền người dùng theo vai trò. Bảo vệ các trang cần đăng nhập. Xây dựng hệ thống mua nội dung trả phí theo sách hoặc theo chương." },
    { name: "Nguyễn Văn D", role: "Quản trị và triển khai", task: "Xây dựng trang quản trị: quản lý sách, chương, danh mục, người dùng. Xây dựng chức năng tải lên ảnh bìa và file PDF. Triển khai hệ thống lên server và kiểm thử." },
  ];

  const dataRows = members.map((m, i) =>
    new TableRow({
      children: [
        cell(String(i + 1), { width: 600, center: true }),
        cell(m.name, { width: 2000 }),
        cell(m.role, { width: 2200 }),
        cell(m.task, { width: 3866 }),
      ],
    })
  );

  return [
    heading1("BẢNG PHÂN CÔNG NHIỆM VỤ"),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [600, 2000, 2200, 3866],
      rows: [headerRow, ...dataRows],
    }),
    pageBreak(),
  ];
}


// ============== I. MỞ ĐẦU ==============
function chapter1() {
  return [
    heading1("I. MỞ ĐẦU"),

    heading2("1.1. Lý do chọn đề tài"),
    para("Trong bối cảnh chuyển đổi số hiện nay, thói quen đọc sách điện tử (e-book) đang phát triển mạnh nhờ các ưu điểm như tiện lợi, truy cập mọi lúc mọi nơi và tiết kiệm chi phí in ấn. Sự phát triển mạnh mẽ của các nền tảng như Kindle, Google Play Books, Wattpad cho thấy xu hướng chuyển dịch rõ ràng sang nội dung số."),
    para("Tuy nhiên, nhiều nền tảng hiện tại còn tồn tại các hạn chế:"),
    bullet("Trải nghiệm đọc chưa đồng nhất giữa nhiều định dạng (PDF, Markdown, EPUB...)."),
    bullet("Công cụ quản trị nội dung chưa tối ưu cho quản trị viên và tác giả."),
    bullet("Chưa hỗ trợ linh hoạt mô hình nội dung miễn phí và trả phí (premium theo chương hoặc theo sách)."),
    bullet("Cơ chế tương tác giữa độc giả và tác giả còn hạn chế."),
    para("Xuất phát từ thực tiễn đó, nhóm lựa chọn đề tài \"Hệ thống quản lý thư viện sách e-book hiện đại\" nhằm xây dựng một nền tảng web có khả năng quản trị tập trung, trải nghiệm đọc tốt và hỗ trợ mô hình kinh doanh nội dung số thực tế."),

    heading2("1.2. Mục tiêu đề tài"),
    numberedItem(1, "Phân tích, thiết kế và triển khai một ứng dụng web fullstack hoàn chỉnh theo kiến trúc Next.js App Router."),
    numberedItem(2, "Xây dựng hệ thống quản lý thư viện e-book gồm 2 phần chính: Admin và Client, hỗ trợ nhiều vai trò: Quản trị viên, Tác giả, Độc giả, Khách."),
    numberedItem(3, "Cung cấp chức năng đọc sách trực tuyến đa định dạng: PDF và Markdown."),
    numberedItem(4, "Triển khai mô hình premium: mua theo chương (chapter) hoặc theo sách (book)."),
    numberedItem(5, "Tạo trải nghiệm giao diện hiện đại theo phong cách Modern Dark Theme + Glassmorphism."),
    numberedItem(6, "Áp dụng stack công nghệ hiện đại: Next.js 15, TypeScript, Tailwind CSS v4, Supabase (PostgreSQL, Auth, Storage)."),

    heading2("1.3. Phạm vi đề tài"),
    para("Bài thực hành tập trung vào việc thiết kế giao diện frontend và xây dựng backend API cho các chức năng cốt lõi. Hệ thống được phát triển trên nền tảng web sử dụng Next.js 15 App Router, TypeScript, Supabase làm Backend-as-a-Service."),
    para([bold("Trong phạm vi triển khai:")]),
    bullet("Quản lý người dùng và phân quyền theo vai trò (RBAC): Admin, Author, Reader, Guest."),
    bullet("Quản lý sách, tác giả, danh mục, chapter với đầy đủ thao tác CRUD."),
    bullet("Upload và lưu trữ nội dung sách PDF/Markdown qua Supabase Storage."),
    bullet("Đọc sách trực tuyến với PDF viewer và Markdown renderer, tương thích đa thiết bị."),
    bullet("Thanh toán nội dung premium ở mức mô phỏng."),
    bullet("Dashboard thống kê cơ bản cho Admin."),
    para([bold("Ngoài phạm vi (phiên bản đồ án):")]),
    bullet("AI gợi ý sách nâng cao theo hành vi thời gian thực."),
    bullet("Hạ tầng phân tán quy mô lớn (microservices toàn diện)."),
    bullet("DRM chuyên sâu cấp doanh nghiệp."),
    pageBreak(),
  ];
}


// ============== II. PHÂN TÍCH THIẾT KẾ ==============
function chapter2() {
  return [
    heading1("II. PHÂN TÍCH THIẾT KẾ"),

    heading2("2.1. Mô tả chức năng hệ thống"),
    para("Hệ thống Thư viện Sách Ebook được thiết kế nhằm cung cấp một nền tảng dịch vụ số hiện đại, cho phép người dùng tra cứu, đọc sách trực tuyến và mua nội dung premium. Dưới đây là phân tích chi tiết các tác nhân và yêu cầu chức năng."),

    // ===== a) Phân tích và xác định Actor =====
    para([bold("a) Phân tích và xác định Actor")], { noIndent: true }),
    para("Dựa trên phân tích nghiệp vụ của hệ thống thư viện sách ebook, hệ thống xác định các actor chính sau:"),

    bullet("Khách (Guest): là đối tượng chưa đăng nhập, có thể duyệt danh sách sách, tìm kiếm, xem thông tin sách và đọc các chương miễn phí hoặc xem trước (preview). Guest không thể mua nội dung premium hay đánh giá sách."),
    bullet("Độc giả (Reader): là người dùng đã đăng ký và đăng nhập. Reader được phép đọc toàn bộ nội dung miễn phí, mua sách/chương premium, đánh giá và nhận xét sách, theo dõi (subscribe) tác giả, và quản lý thông tin cá nhân."),
    bullet("Tác giả (Author): là người dùng có vai trò sáng tạo nội dung. Author có thể tạo và quản lý sách, soạn thảo chương (Markdown/PDF), thiết lập chế độ premium, xuất bản sách, và quản lý hồ sơ tác giả."),
    bullet("Quản trị viên (Admin): là actor có quyền cao nhất trong hệ thống. Admin chịu trách nhiệm quản lý tài khoản người dùng, phân quyền, duyệt nội dung, quản lý danh mục, giám sát giao dịch mua, và xem báo cáo thống kê tổng thể."),

    // ===== b) Yêu cầu chức năng =====
    para([bold("b) Yêu cầu chức năng")], { noIndent: true }),
    para("Từ các actor đã xác định, các yêu cầu chức năng của hệ thống được phân tích và mô tả thông qua các nhóm chức năng sau:"),

    numberedItem(1, "Xác thực và phân quyền: Đăng ký, đăng nhập, quản lý phiên, phân quyền RBAC."),
    bullet("Đăng ký tài khoản bằng email và mật khẩu."),
    bullet("Đăng nhập / Đăng xuất, quản lý session JWT."),
    bullet("Phân quyền theo vai trò: ADMIN, AUTHOR, READER."),
    bullet("Cập nhật thông tin cá nhân, avatar."),

    numberedItem(2, "Quản lý sách và chương: CRUD sách, soạn chương, xuất bản."),
    bullet("Tạo sách mới với metadata (title, slug, mô tả, cover, pricing mode)."),
    bullet("Soạn thảo chương theo định dạng Markdown hoặc upload PDF."),
    bullet("Thiết lập chế độ premium: FREE, BOOK_PREMIUM, CHAPTER_PREMIUM."),
    bullet("Xuất bản / Hủy xuất bản sách."),

    numberedItem(3, "Quản lý danh mục: Phân loại sách theo chủ đề."),
    bullet("Tạo / sửa / xóa danh mục."),
    bullet("Gán nhiều danh mục cho một sách (quan hệ N-N)."),
    bullet("Lọc và tìm kiếm sách theo danh mục."),

    numberedItem(4, "Đọc sách trực tuyến: Đọc sách online theo quyền truy cập."),
    bullet("Mở sách và chương theo slug."),
    bullet("Kiểm tra quyền truy cập: miễn phí, xem trước, đã mua."),
    bullet("Render nội dung Markdown và PDF viewer."),
    bullet("Ghi nhận tiến độ đọc (ReadingProgress)."),

    numberedItem(5, "Theo dõi tác giả: Subscribe / Unsubscribe."),
    bullet("Theo dõi tác giả yêu thích."),
    bullet("Xem danh sách tác giả đang theo dõi."),

    numberedItem(6, "Mua nội dung premium: Thanh toán và mở khóa nội dung."),
    bullet("Chọn mua theo sách hoặc theo chương."),
    bullet("Xử lý giao dịch qua cổng thanh toán."),
    bullet("Mở khóa nội dung sau khi thanh toán thành công."),

    numberedItem(7, "Đánh giá và nhận xét: Reader đánh giá sách."),
    bullet("Đánh giá sao (1-5) và viết nhận xét."),
    bullet("Chỉnh sửa / xóa nhận xét của mình."),
    bullet("Admin kiểm duyệt nhận xét vi phạm."),

    numberedItem(8, "Quản trị hệ thống: Dashboard và quản lý tổng thể."),
    bullet("Quản lý user, role, author profile."),
    bullet("Quản lý sách, chương, danh mục, giao dịch."),
    bullet("Dashboard thống kê cơ bản."),

    // ===== c) Mô tả chi tiết từng module =====
    para([bold("c) Mô tả chi tiết từng module")], { noIndent: true }),

    heading3("Module Xác thực & Phân quyền"),
    para("Người dùng cần có khả năng tạo tài khoản và đăng nhập an toàn để truy cập hệ thống. Module này đảm bảo:"),
    bullet("Guest có thể đăng ký tài khoản Reader bằng email và mật khẩu qua Supabase Auth."),
    bullet("Đăng nhập/đăng xuất với session JWT tự động, bảo mật phiên làm việc."),
    bullet("Phân quyền theo vai trò (RBAC): ADMIN quản trị toàn bộ, AUTHOR quản lý sách của mình, READER đọc và đánh giá sách."),
    bullet("Reader có thể cập nhật thông tin cá nhân, đổi avatar, và quản lý hồ sơ."),

    heading3("Module Quản lý Sách"),
    para("Tác giả cần một công cụ dễ sử dụng để tạo và quản lý nội dung sách của mình. Module này cho phép:"),
    bullet("Author tạo sách mới với đầy đủ metadata: title, slug, mô tả, ảnh bìa, chế độ giá."),
    bullet("Soạn thảo chương sách theo định dạng Markdown (trình soạn thảo trực tiếp) hoặc upload file PDF."),
    bullet("Quản lý thứ tự chương, sắp xếp nội dung hợp lý."),
    bullet("Thiết lập chế độ truy cập: FREE (miễn phí toàn bộ), BOOK_PREMIUM (mua cả sách), CHAPTER_PREMIUM (mua từng chương)."),
    bullet("Xuất bản / hủy xuất bản sách khi cần."),

    heading3("Module Quản lý Danh mục"),
    para("Người dùng muốn tìm kiếm sách nhanh chóng theo chủ đề quan tâm. Module danh mục giúp:"),
    bullet("Admin tạo, sửa, xóa danh mục phân loại sách."),
    bullet("Gán nhiều danh mục cho một sách (quan hệ N-N qua bảng BookCategory)."),
    bullet("Reader lọc và duyệt sách theo danh mục với URL slug thân thiện SEO."),

    heading3("Module Đọc sách Online"),
    para("Độc giả mong muốn đọc sách trực tuyến mượt mà, với nội dung được bảo vệ theo quyền truy cập. Module này cung cấp:"),
    bullet("Mở sách theo slug, tải metadata và danh sách chương."),
    bullet("Kiểm tra quyền truy cập tự động: chương miễn phí, xem trước (preview), hoặc đã mua."),
    bullet("Render nội dung: Markdown renderer cho chương văn bản, PDF viewer cho file PDF."),
    bullet("Ghi nhận tiến độ đọc (ReadingProgress) theo chương, vị trí đọc, thời gian."),
    bullet("Gợi ý chương kế tiếp để reader tiếp tục đọc."),

    heading3("Module Subscribe Tác giả"),
    para("Độc giả muốn theo dõi tác giả yêu thích để cập nhật sách mới. Module này hỗ trợ:"),
    bullet("Reader subscribe/unsubscribe tác giả."),
    bullet("Hiển thị danh sách tác giả đang theo dõi trên trang cá nhân."),
    bullet("Gợi ý sách mới từ tác giả mà reader đã subscribe."),

    heading3("Module Premium & Thanh toán"),
    para("Độc giả muốn mua nội dung premium một cách đơn giản và an toàn. Module thanh toán xử lý:"),
    bullet("Hiển thị paywall khi reader truy cập nội dung premium chưa mua."),
    bullet("Tạo đơn mua (Purchase) theo targetType: mua cả sách (BOOK) hoặc từng chương (CHAPTER)."),
    bullet("Xử lý luồng thanh toán: khởi tạo PENDING → chuyển cổng thanh toán → callback → COMPLETED/FAILED."),
    bullet("Mở khóa nội dung tự động khi giao dịch thành công."),

    heading3("Module Đánh giá & Nhận xét"),
    para("Độc giả muốn chia sẻ cảm nhận và đọc đánh giá từ người đọc khác trước khi chọn sách. Module này cho phép:"),
    bullet("Reader đánh giá sao (1-5) và viết nhận xét chi tiết cho mỗi sách."),
    bullet("Chỉnh sửa hoặc xóa nhận xét của bản thân."),
    bullet("Admin kiểm duyệt nhận xét vi phạm (isVisible)."),
    bullet("Hệ thống tự động tính rating trung bình của sách."),

    heading3("Module Quản trị hệ thống"),
    para("Admin cần giám sát và điều phối toàn bộ hoạt động nền tảng. Module quản trị bao gồm:"),
    bullet("Quản lý tài khoản người dùng: xem, sửa role, vô hiệu hóa."),
    bullet("Quản lý hồ sơ tác giả: duyệt xác thực tác giả."),
    bullet("Quản lý sách, chương, danh mục: CRUD toàn diện."),
    bullet("Quản lý giao dịch mua: theo dõi Purchase, xử lý tranh chấp."),
    bullet("Dashboard báo cáo: thống kê số sách, user, giao dịch, doanh thu cơ bản."),

    // ===== d) Biểu đồ Usecase tổng quát =====
    para([bold("d) Biểu đồ Usecase tổng quát")], { noIndent: true }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [loadImage("uc_tong_quat.png", 480, 500)],
    }),
    para("Hình: Biểu đồ Usecase tổng quát", { center: true, noIndent: true }),
    para(""),

    heading2("2.2. Thiết kế cơ sở dữ liệu"),
    para("Hệ thống sử dụng Supabase PostgreSQL (managed) làm cơ sở dữ liệu chính. Bảng auth.users do Supabase Auth quản lý tự động, bảng profiles là bảng custom liên kết 1-1 với auth.users qua id. Dưới đây là mô tả các bảng chính:"),
  ];
}

function chapter2Tables() {
  // Bảng mô tả CSDL
  const dbHeaderRow = new TableRow({
    children: [
      cell("Bảng", { width: 2000, header: true, bold: true }),
      cell("Mô tả", { width: 3200, header: true, bold: true }),
      cell("Các trường chính", { width: 3466, header: true, bold: true }),
    ],
  });

  const tables = [
    { name: "profiles", desc: "Mở rộng auth.users, chứa thông tin user", fields: "id, name, email, role, image, created_at" },
    { name: "author_profiles", desc: "Hồ sơ tác giả", fields: "id, user_id, pen_name, bio, avatar_url, social_links, is_verified" },
    { name: "books", desc: "Sách trong hệ thống", fields: "id, author_id, title, slug, description, cover_image_url, format_type, premium_mode, is_published, book_price_cents" },
    { name: "chapters", desc: "Chương sách", fields: "id, book_id, title, slug, chapter_order, content_markdown, pdf_file_url, is_free_preview, is_premium" },
    { name: "categories", desc: "Danh mục phân loại sách", fields: "id, name, slug, description" },
    { name: "book_categories", desc: "Bảng nối N-N sách-danh mục", fields: "book_id, category_id" },
    { name: "subscriptions", desc: "Theo dõi tác giả", fields: "id, subscriber_id, author_id" },
    { name: "purchases", desc: "Giao dịch mua premium", fields: "id, user_id, target_type, book_id, chapter_id, amount_cents, status, currency" },
    { name: "reading_progress", desc: "Tiến độ đọc sách", fields: "id, user_id, book_id, chapter_id, percent, position, last_read_at" },
    { name: "reviews", desc: "Đánh giá và nhận xét sách", fields: "id, user_id, book_id, rating, title, content, is_visible" },
  ];

  const dbRows = tables.map(t =>
    new TableRow({
      children: [
        cell(t.name, { width: 2000 }),
        cell(t.desc, { width: 3200 }),
        cell(t.fields, { width: 3466 }),
      ],
    })
  );

  return [
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [2000, 3200, 3466],
      rows: [dbHeaderRow, ...dbRows],
    }),
    para(""), // spacing

    heading3("Quan hệ giữa các bảng"),
    para([bold("Quan hệ 1-1: "), run("auth.users — profiles (trigger auto-create), profiles — author_profiles (qua user_id UNIQUE).")]),
    para([bold("Quan hệ 1-N: "), run("author_profiles → books, books → chapters, profiles → purchases, profiles → reviews, books → reviews, profiles → reading_progress, profiles → subscriptions, author_profiles → subscriptions.")]),
    para([bold("Quan hệ N-N: "), run("books ↔ categories qua book_categories. Một sách thuộc nhiều danh mục, một danh mục chứa nhiều sách.")]),
    para(""),

    // Biểu đồ lớp thực thể
    heading3("Sơ đồ lớp thực thể"),
    para("Dựa trên nghiệp vụ của hệ thống thư viện sách ebook, các thực thể chính trong hệ thống được mô hình hóa như sau:"),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [loadImage("class_diagram.png", 500, 520)],
    }),
    para("Hình: Biểu đồ lớp thực thể", { center: true, noIndent: true }),
    para(""),

    heading2("2.3. Đặc tả Use Case"),
    para("Dưới đây là đặc tả chi tiết các Use Case quan trọng nhất của hệ thống:"),
  ];
}

// Helper: load image file as ImageRun
function loadImage(filename, width, height) {
  const imgPath = path.join(__dirname, filename);
  return new ImageRun({
    data: fs.readFileSync(imgPath),
    transformation: { width, height },
    type: "png",
  });
}

// Helper: 2-column UC spec table row
function ucRow(label, content) {
  const contentChildren = typeof content === "string"
    ? [new Paragraph({ spacing: { after: 40 }, children: [run(content)] })]
    : (Array.isArray(content) ? content : [content]);
  return new TableRow({
    children: [
      new TableCell({
        borders,
        margins: cellMargins,
        width: { size: 2200, type: WidthType.DXA },
        children: [new Paragraph({ children: [bold(label)] })],
      }),
      new TableCell({
        borders,
        margins: cellMargins,
        width: { size: CONTENT_WIDTH - 2200, type: WidthType.DXA },
        children: contentChildren,
      }),
    ],
  });
}

// Helper: multi-line cell content
function ucLines(lines) {
  return lines.map(l => new Paragraph({ spacing: { after: 40 }, children: [run(l)] }));
}

function chapter2UseCases() {
  return [
    // ========== UC-01: Đăng ký tài khoản ==========
    heading3("UC-01: Đăng ký tài khoản"),

    // a) Biểu đồ Usecase
    para([bold("a) Biểu đồ Usecase")], { noIndent: true }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [loadImage("uc_dang_ky.png", 420, 440)],
    }),
    para("Hình 1: Biểu đồ Usecase Đăng ký tài khoản", { center: true, noIndent: true }),

    // b) Đặc tả Usecase
    para([bold("b) Đặc tả Usecase")], { noIndent: true }),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [2200, CONTENT_WIDTH - 2200],
      layout: TableLayoutType.FIXED,
      rows: [
        ucRow("Usecase", "Đăng ký tài khoản"),
        ucRow("Mục đích", "Cho phép khách (Guest) tạo tài khoản Reader mới để sử dụng hệ thống."),
        ucRow("Tác nhân", "Khách (Guest)"),
        ucRow("Mô tả ngắn gọn", "Use Case cho phép khách đăng ký tài khoản mới trên hệ thống bằng email và mật khẩu, qua quá trình kiểm tra dữ liệu hợp lệ."),
        ucRow("Tiền điều kiện", ucLines([
          "- Khách chưa đăng nhập vào hệ thống.",
          "- Email chưa tồn tại trong hệ thống.",
        ])),
        ucRow("Luồng chính", ucLines([
          "1. Khách truy cập trang đăng ký.",
          "2. Khách nhập họ tên, email, mật khẩu.",
          "3. Hệ thống validate định dạng dữ liệu.",
          "4. Hệ thống kiểm tra email trùng lặp.",
          "5. Supabase Auth hash mật khẩu và tạo User mới.",
          "6. Trigger tự động tạo bản ghi profiles.",
          "7. Hệ thống tạo session JWT.",
          "8. Điều hướng về trang chính.",
        ])),
        ucRow("Ngoại lệ", ucLines([
          "E1: Email đã tồn tại → Thông báo lỗi.",
          "E2: Mật khẩu yếu → Yêu cầu nhập lại.",
        ])),
      ],
    }),
    para(""),

    // ========== UC-02: Đọc sách online ==========
    heading3("UC-02: Đọc sách online"),

    para([bold("a) Biểu đồ Usecase")], { noIndent: true }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [loadImage("uc_doc_sach.png", 440, 460)],
    }),
    para("Hình 2: Biểu đồ Usecase Đọc sách online", { center: true, noIndent: true }),

    para([bold("b) Đặc tả Usecase")], { noIndent: true }),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [2200, CONTENT_WIDTH - 2200],
      layout: TableLayoutType.FIXED,
      rows: [
        ucRow("Usecase", "Đọc sách online"),
        ucRow("Mục đích", "Cho phép người dùng đọc sách trực tuyến theo quyền truy cập."),
        ucRow("Tác nhân", "Khách (Guest), Độc giả (Reader)"),
        ucRow("Mô tả ngắn gọn", "Use Case cho phép người dùng tra cứu và đọc sách/chương trực tuyến. Hệ thống kiểm tra quyền truy cập (miễn phí, xem trước, đã mua) trước khi hiển thị nội dung."),
        ucRow("Tiền điều kiện", ucLines([
          "- Sách đã được xuất bản (is_published = true).",
          "- Chương đã tồn tại trong hệ thống.",
        ])),
        ucRow("Luồng chính", ucLines([
          "1. Người dùng chọn sách từ danh sách hoặc tìm kiếm.",
          "2. Hệ thống tải metadata và danh sách chương.",
          "3. Người dùng chọn chương muốn đọc.",
          "4. Hệ thống kiểm tra quyền truy cập (FREE/PREVIEW/PURCHASED).",
          "5. Hệ thống render nội dung: Markdown renderer hoặc PDF viewer.",
          "6. Hệ thống ghi nhận tiến độ đọc (ReadingProgress).",
          "7. Gợi ý chương kế tiếp.",
        ])),
        ucRow("Ngoại lệ", ucLines([
          "E1: Chương chưa publish → Hiển thị trang 404.",
          "E2: Chương premium chưa mua → Hiển thị paywall.",
          "E3: Lỗi tải file PDF → Thông báo lỗi.",
        ])),
      ],
    }),
    para(""),

    // ========== UC-03: Mua sách/chương premium ==========
    heading3("UC-03: Mua sách/chương premium"),

    para([bold("a) Biểu đồ Usecase")], { noIndent: true }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [loadImage("uc_mua_premium.png", 440, 460)],
    }),
    para("Hình 3: Biểu đồ Usecase Mua sách/chương premium", { center: true, noIndent: true }),

    para([bold("b) Đặc tả Usecase")], { noIndent: true }),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [2200, CONTENT_WIDTH - 2200],
      layout: TableLayoutType.FIXED,
      rows: [
        ucRow("Usecase", "Mua sách/chương premium"),
        ucRow("Mục đích", "Cho phép Độc giả thanh toán để mở khóa nội dung premium."),
        ucRow("Tác nhân", "Độc giả (Reader), Cổng thanh toán (Payment Gateway)"),
        ucRow("Mô tả ngắn gọn", "Use Case cho phép Độc giả thanh toán để mở khóa nội dung premium theo sách hoặc theo chương, thông qua cổng thanh toán."),
        ucRow("Tiền điều kiện", ucLines([
          "- Độc giả đã đăng nhập hệ thống.",
          "- Sách/chương ở chế độ premium (BOOK_PREMIUM hoặc CHAPTER_PREMIUM).",
          "- Độc giả chưa mua nội dung này.",
        ])),
        ucRow("Luồng chính", ucLines([
          '1. Độc giả bấm nút "Mua ngay" trên paywall.',
          "2. Hệ thống xác định targetType (BOOK/CHAPTER) và số tiền.",
          "3. Hệ thống tạo bản ghi Purchase với status PENDING.",
          "4. Chuyển sang cổng thanh toán.",
          "5. Độc giả hoàn tất thanh toán.",
          "6. Cổng thanh toán gọi callback.",
          "7. Hệ thống cập nhật Purchase status = COMPLETED.",
          "8. Mở khóa nội dung cho Độc giả.",
        ])),
        ucRow("Ngoại lệ", ucLines([
          "E1: Thanh toán thất bại → Cập nhật status = FAILED, thông báo lỗi.",
          "E2: Timeout thanh toán → Giữ PENDING, cho phép thử lại.",
        ])),
      ],
    }),
    pageBreak(),
  ];
}


// ============== III. TRIỂN KHAI ==============
function chapter3() {
  return [
    heading1("III. TRIỂN KHAI"),

    heading2("3.1. Công nghệ sử dụng"),
    para("Hệ thống sử dụng các công nghệ sau:"),

    // Bảng công nghệ
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [2000, 3000, 3666],
      rows: [
        new TableRow({ children: [
          cell("Phân loại", { header: true, bold: true, width: 2000 }),
          cell("Công nghệ", { header: true, bold: true, width: 3000 }),
          cell("Vai trò", { header: true, bold: true, width: 3666 }),
        ]}),
        ...([
          ["Frontend", "Next.js 15, TypeScript, Tailwind CSS v4", "Framework React, kiểm tra kiểu, styling"],
          ["Backend", "Server Actions, API Routes", "Xử lý logic nghiệp vụ, API endpoints"],
          ["CSDL", "PostgreSQL", "CSDL quan hệ, RLS, migration"],
          ["Xác thực", "Authentication (email + password)", "Quản lý session, JWT, phân quyền"],
          ["Lưu trữ", "Storage", "Upload/hiển thị file PDF, ảnh bìa"],
          ["Giao diện", "Tailwind CSS v4 + shadcn/ui", "Dark theme, responsive"],
          ["Icon", "Lucide React", "Bộ icon SVG nhẹ"],
          ["Triển khai", "Vercel / Docker", "Hosting, deploy tự động"],
        ].map(([cat, tech, role]) =>
          new TableRow({ children: [
            cell(cat, { width: 2000 }),
            cell(tech, { width: 3000 }),
            cell(role, { width: 3666 }),
          ]})
        )),
      ],
    }),

    heading2("3.2. Kiến trúc hệ thống"),
    para("Hệ thống được xây dựng theo mô hình MVC (Model-View-Controller), trong đó các thành phần được phân tách rõ ràng:"),
    bullet("Model: Định nghĩa kiểu dữ liệu TypeScript (src/types/), schema PostgreSQL, validation với Zod."),
    bullet("View: Các trang và component React (src/app/, src/components/), gồm Server Components render HTML phía server và Client Components xử lý tương tác. Giao diện dùng Tailwind CSS và shadcn/ui."),
    bullet("Controller: Server Actions (src/server/actions/) xử lý logic nghiệp vụ CRUD, API Routes phục vụ tìm kiếm, Middleware kiểm tra xác thực và phân quyền."),
    para("Tầng dữ liệu sử dụng PostgreSQL với Row Level Security (RLS) để phân quyền truy cập tại tầng CSDL. Hệ thống xác thực quản lý session qua JWT, dịch vụ lưu trữ file quản lý ảnh bìa và PDF."),
  ];
}

function chapter3Code() {
  return [
    heading2("3.3. Cấu trúc thư mục"),
    para("Dự án sử dụng cấu trúc thư mục module hóa theo chức năng (feature-based):"),
    bullet("src/app/(admin)/ — Routes trang quản trị, dashboard"),
    bullet("src/app/(client)/ — Routes trang client: trang chủ, duyệt sách, đọc sách"),
    bullet("src/app/(auth)/ — Routes đăng nhập, đăng ký"),
    bullet("src/app/api/ — API Route Handlers"),
    bullet("src/actions/ — Server Actions (mutations)"),
    bullet("src/components/ — Shared UI components"),
    bullet("src/lib/ — Utilities, Supabase client, helpers"),
    bullet("src/types/ — TypeScript type definitions"),

    heading2("3.4. Code tiêu biểu"),
    heading3("3.4.1. Khởi tạo kết nối CSDL"),
    para("Hệ thống tạo hai loại kết nối: Server client (dùng trong Server Components / Server Actions) và Browser client (dùng trong Client Components):"),
    para("Server client truy cập cookie để duy trì session xác thực khi render phía server. Browser client sử dụng Singleton pattern để tránh tạo lại instance khi re-render."),

    heading3("3.4.2. Middleware bảo vệ Route"),
    para("Middleware Next.js chạy trước mọi request, thực hiện:"),
    bullet("(1) Refresh session xác thực từ cookie."),
    bullet("(2) Kiểm tra người dùng đã đăng nhập chưa — nếu chưa, chuyển hướng về trang đăng nhập (trừ trang công khai)."),
    bullet("(3) Kiểm tra vai trò ADMIN khi truy cập route /admin/* — nếu không phải admin, chuyển hướng về trang chủ."),
    para("Cơ chế này đảm bảo mọi trang nhạy cảm được bảo vệ trước khi nội dung được render."),

    heading3("3.4.3. Server Actions — Quản lý sách"),
    para("Server Actions giúp thực thi logic nghiệp vụ trực tiếp trên server, giảm thiểu API boilerplate. Ví dụ với hàm createBook:"),
    bullet("Validate input data (title, description, format_type)."),
    bullet("Tự động generate slug từ title."),
    bullet("Upload ảnh bìa lên dịch vụ lưu trữ file."),
    bullet("Insert record vào bảng books."),
    bullet("Revalidate cache path /admin/books."),
    para("Tương tự, updateBook, deleteBook, publishBook, unpublishBook được xây dựng với cùng pattern xử lý lỗi và revalidation."),

    heading3("3.4.4. API Route — Tìm kiếm sách"),
    para("API endpoint GET /api/books xử lý tìm kiếm và phân trang:"),
    bullet("Hỗ trợ query parameters: q (từ khóa), category, page, limit."),
    bullet("Tìm kiếm không phân biệt hoa thường trên title, description."),
    bullet("Lọc theo danh mục qua bảng liên kết book_categories."),
    bullet("Phân trang với range query, trả về tổng số kết quả trong header."),

    heading3("3.4.5. Premium Access Control"),
    para("Logic kiểm tra quyền truy cập premium được triển khai ở tầng server:"),
    bullet("checkChapterAccess(userId, bookId, chapterId): kiểm tra chương có is_free_preview không, hoặc user đã có Purchase COMPLETED cho từng chương hoặc cả sách."),
    bullet("checkBookAccess(userId, bookId): tổng hợp trạng thái truy cập toàn bộ sách dựa trên premium_mode (FREE / BOOK_PREMIUM / CHAPTER_PREMIUM)."),
    bullet("Mở khóa nội dung chỉ khi có bản ghi Purchase hợp lệ (status = COMPLETED)."),
    pageBreak(),
  ];
}


// ============== IV. KẾT QUẢ VÀ ĐÁNH GIÁ ==============
function chapter4() {
  return [
    heading1("IV. KẾT QUẢ VÀ ĐÁNH GIÁ"),

    heading2("4.1. Kết quả đạt được"),
    para("Sau quá trình phân tích, thiết kế và triển khai, hệ thống đã hoàn thành các chức năng chính sau:"),

    heading3("Phía Client (Người dùng)"),
    bullet("Trang chủ hiển thị sách mới, sách nổi bật, duyệt theo danh mục."),
    bullet("Trang chi tiết sách: mô tả, thông tin tác giả, danh sách chương, đánh giá, nút mua premium."),
    bullet("Đọc sách online: PDF viewer và Markdown renderer, dark mode, lưu tiến độ đọc."),
    bullet("Tìm kiếm sách theo từ khóa, lọc theo danh mục."),
    bullet("Đăng ký/đăng nhập, quản lý hồ sơ cá nhân, theo dõi tác giả."),
    bullet("Mua sách/chương premium với luồng thanh toán mô phỏng."),
    bullet("Đánh giá sách 1-5 sao, viết nhận xét."),

    heading3("Phía Admin (Quản trị)"),
    bullet("Dashboard tổng quan với thống kê: tổng sách, tổng user, tổng doanh thu."),
    bullet("Quản lý sách: CRUD đầy đủ, upload cover + PDF, xuất bản/hủy xuất bản."),
    bullet("Quản lý chương: thêm/sửa/xóa chương, sắp xếp thứ tự, soạn thảo Markdown."),
    bullet("Quản lý danh mục: tạo/sửa/xóa, gán sách vào nhiều danh mục."),
    bullet("Quản lý người dùng: xem danh sách, đổi role, khóa tài khoản."),
    bullet("Quản lý giao dịch mua premium."),

    heading2("4.2. Đánh giá"),
    heading3("Ưu điểm"),
    bullet("Giao diện hiện đại với chế độ tối, responsive trên nhiều kích cỡ màn hình."),
    bullet("Kiến trúc MVC rõ ràng, tách biệt giữa giao diện, logic xử lý và dữ liệu."),
    bullet("TypeScript kiểm tra kiểu dữ liệu xuyên suốt từ CSDL đến giao diện."),
    bullet("Bảo mật đa lớp: xác thực, RLS tại tầng CSDL, middleware bảo vệ trang."),
    bullet("Server Actions giúp xử lý logic nghiệp vụ trực tiếp trên server, giảm code API."),

    heading3("Hạn chế"),
    bullet("Chưa tích hợp cổng thanh toán thực tế (hiện ở chế độ mô phỏng)."),
    bullet("Chưa có chức năng AI gợi ý sách nâng cao."),
    bullet("Chưa hỗ trợ đọc offline hoặc đồng bộ tiến độ giữa nhiều thiết bị."),
    bullet("Chưa triển khai hệ thống notification real-time đầy đủ."),
    bullet("Chưa có bộ test tự động (unit test, e2e test) hoàn chỉnh."),

    heading2("4.3. So sánh với yêu cầu ban đầu"),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [3800, 1500, 3366],
      rows: [
        new TableRow({ children: [
          cell("Yêu cầu", { header: true, bold: true, width: 3800 }),
          cell("Trạng thái", { header: true, bold: true, width: 1500, center: true }),
          cell("Ghi chú", { header: true, bold: true, width: 3366 }),
        ]}),
        ...([
          ["Quản lý sách CRUD", "✅ Hoàn thành", "Admin + Author"],
          ["Đọc sách online (PDF/MD)", "✅ Hoàn thành", "PDF viewer + Markdown renderer"],
          ["Xác thực & Phân quyền", "✅ Hoàn thành", "Authentication + RBAC"],
          ["Premium gating", "✅ Hoàn thành", "Mua theo book/chapter"],
          ["Tìm kiếm & Lọc", "✅ Hoàn thành", "Keyword + category filter"],
          ["Review & Rating", "✅ Hoàn thành", "1-5 sao + nhận xét"],
          ["Admin Dashboard", "✅ Hoàn thành", "Thống kê + quản lý"],
          ["Thanh toán thực tế", "⏳ Chưa", "Hiện ở chế độ mock"],
          ["AI gợi ý sách", "⏳ Chưa", "Kế hoạch phát triển"],
        ].map(([req, status, note]) =>
          new TableRow({ children: [
            cell(req, { width: 3800 }),
            cell(status, { width: 1500, center: true }),
            cell(note, { width: 3366 }),
          ]})
        )),
      ],
    }),
    pageBreak(),
  ];
}


// ============== V. KẾT LUẬN ==============
function chapter5() {
  return [
    heading1("V. KẾT LUẬN"),

    heading2("5.1. Tổng kết"),
    para("Qua quá trình thực hiện bài tập lớn môn Lập trình Web, nhóm đã hoàn thành việc xây dựng hệ thống quản lý thư viện sách e-book với đầy đủ các chức năng chính đã đề ra. Hệ thống gồm hai phần: trang dành cho người dùng (Client) và trang quản trị (Admin), được phát triển theo mô hình MVC."),
    para("Về phía người dùng, hệ thống cho phép duyệt sách, tìm kiếm theo từ khóa và danh mục, đọc sách trực tuyến với hai định dạng PDF và Markdown, đánh giá sách cũng như theo dõi tác giả yêu thích. Người dùng còn có thể mua nội dung trả phí theo sách hoặc theo từng chương."),
    para("Về phía quản trị, Admin có thể quản lý toàn bộ sách, chương, danh mục, người dùng và các giao dịch mua. Trang dashboard cung cấp số liệu thống kê tổng quan cho quản trị viên."),
    para("Nhìn chung, hệ thống đã đáp ứng được phần lớn yêu cầu ban đầu. Kiến trúc MVC giúp tách biệt rõ giữa giao diện, xử lý logic và dữ liệu, tạo thuận lợi cho việc bảo trì sau này. Giao diện được thiết kế theo phong cách tối (dark theme) và tương thích với nhiều kích thước màn hình."),

    heading2("5.2. Bài học kinh nghiệm"),
    para("Trong quá trình thực hiện đồ án, nhóm đã rút ra được một số bài học quan trọng:"),
    bullet("Việc thiết kế cơ sở dữ liệu kỹ lưỡng ngay từ đầu giúp hạn chế phải sửa lại cấu trúc về sau. Nhóm nhận thấy nếu bỏ qua bước này, việc thay đổi schema sau khi đã viết code sẽ mất rất nhiều thời gian."),
    bullet("Phân quyền dữ liệu ngay tại tầng cơ sở dữ liệu là cách làm an toàn và hiệu quả hơn so với chỉ kiểm tra ở tầng ứng dụng."),
    bullet("Sử dụng TypeScript thay vì JavaScript thuần giúp nhóm phát hiện lỗi ngay khi viết code, giảm đáng kể số lỗi phát sinh lúc chạy thử."),
    bullet("Tận dụng các thư viện giao diện có sẵn giúp đẩy nhanh tiến độ xây dựng phần hiển thị, để nhóm có thêm thời gian tập trung vào các chức năng nghiệp vụ."),
    bullet("Phân công công việc theo từng module riêng biệt giúp các thành viên làm việc song song mà ít xung đột code."),

    heading2("5.3. Hướng phát triển"),
    para("Mặc dù hệ thống đã hoạt động ổn định với các chức năng cốt lõi, nhóm nhận thấy vẫn còn nhiều điểm có thể cải thiện trong tương lai:"),
    bullet("Tích hợp cổng thanh toán thực tế thay cho chế độ mô phỏng hiện tại, giúp hệ thống có thể sử dụng được trong thực tế."),
    bullet("Xây dựng tính năng gợi ý sách dựa trên sở thích và lịch sử đọc của người dùng."),
    bullet("Thêm chức năng thông báo để người dùng biết khi có sách mới hoặc tác giả đăng tải nội dung."),
    bullet("Hỗ trợ đọc sách khi không có kết nối mạng và tự động đồng bộ dữ liệu khi có mạng trở lại."),
    bullet("Mở rộng hỗ trợ thêm định dạng sách EPUB bên cạnh PDF và Markdown."),
    bullet("Xây dựng quy trình kiểm thử tự động để đảm bảo chất lượng khi bổ sung tính năng mới."),
    bullet("Phát triển thêm ứng dụng di động để người dùng có thể đọc sách trên điện thoại."),
    pageBreak(),
  ];
}

// ============== TÀI LIỆU THAM KHẢO ==============
function references() {
  const refs = [
    "Next.js Documentation - https://nextjs.org/docs",
    "Supabase Documentation - https://supabase.com/docs",
    "TypeScript Handbook - https://www.typescriptlang.org/docs",
    "Tailwind CSS Documentation - https://tailwindcss.com/docs",
    "shadcn/ui - https://ui.shadcn.com",
    "PostgreSQL Documentation - https://www.postgresql.org/docs",
    "React Documentation - https://react.dev",
    "Vercel Deployment Guide - https://vercel.com/docs",
    "Lucide Icons - https://lucide.dev",
    "MDN Web Docs - https://developer.mozilla.org",
  ];

  return [
    heading1("TÀI LIỆU THAM KHẢO"),
    ...refs.map((r, i) =>
      new Paragraph({
        spacing: { after: 80 },
        indent: { left: 360, hanging: 360 },
        children: [run(`[${i + 1}] ${r}`)],
      })
    ),
  ];
}


// ============== MAIN: BUILD DOCUMENT ==============
async function main() {
  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: FONT, size: FONT_SIZE },
          paragraph: { spacing: { line: LINE_SPACING } },
        },
      },
      paragraphStyles: [
        {
          id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { size: 32, bold: true, font: FONT },
          paragraph: { spacing: { before: 360, after: 200 }, outlineLevel: 0 },
        },
        {
          id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { size: 28, bold: true, font: FONT },
          paragraph: { spacing: { before: 240, after: 160 }, outlineLevel: 1 },
        },
        {
          id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { size: FONT_SIZE, bold: true, font: FONT },
          paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 2 },
        },
      ],
    },
    numbering: {
      config: [{
        reference: "default-numbering",
        levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT }],
      }],
    },
    sections: [
      // Trang bìa + phân công + mục lục
      {
        properties: {
          page: { size: PAGE_A4, margin: MARGIN },
        },
        children: [
          ...coverPage(),
          ...taskAssignmentPage(),
          heading1("MỤC LỤC"),
          new TableOfContents("Mục lục", {
            hyperlink: true,
            headingStyleRange: "1-3",
          }),
          para("(Nhấn Ctrl+A rồi F9 trong Word để cập nhật Mục lục)"),
          pageBreak(),
        ],
      },
      // Nội dung chính
      {
        properties: {
          page: { size: PAGE_A4, margin: MARGIN },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [new TextRun({ text: "Báo cáo thực hành – Lập trình Web", font: FONT, size: 20, italics: true })],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 20 }),
                ],
              }),
            ],
          }),
        },
        children: [
          ...chapter1(),
          ...chapter2(),
          ...chapter2Tables(),
          ...chapter2UseCases(),
          ...chapter3(),
          ...chapter3Code(),
          ...chapter4(),
          ...chapter5(),
          ...references(),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const outPath = "docs/BaoCaoThucHanh_ThuVienSachEbook.docx";
  fs.writeFileSync(outPath, buffer);
  console.log(`✅ Report generated: ${outPath}`);
  console.log(`   Size: ${(buffer.length / 1024).toFixed(1)} KB`);
}

main().catch(err => {
  console.error("❌ Error generating report:", err);
  process.exit(1);
});
