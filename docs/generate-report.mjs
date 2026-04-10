// generate-report.mjs — Tạo báo cáo thực hành DOCX cho project Book Library
// Chạy: node docs/generate-report.mjs

import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, PageNumber, PageBreak, LevelFormat,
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
    new Paragraph({ alignment: center, spacing: { before: 600, after: 0 }, children: [coverRun("BÀI TẬP THỰC HÀNH", 36, true)] }),
    new Paragraph({ alignment: center, spacing: { after: 600 }, children: [coverRun("LẬP TRÌNH WEB", 36, true)] }),
    new Paragraph({ alignment: center, spacing: { before: 400, after: 800 }, children: [
      coverRun("Đề tài: ", 28, true),
      coverRun("Hệ thống quản lý thư viện sách e-book hiện đại", 28, true),
    ]}),
    new Paragraph({ alignment: center, spacing: { before: 800, after: 100 }, children: [coverRun("Nhóm thực hiện: Nhóm 01", 26, true)] }),
    new Paragraph({ alignment: center, spacing: { after: 0 }, children: [
      coverRun("Sinh viên", 26, true),
      coverRun("                    ", 26),
      coverRun("Mã sinh viên", 26, true),
    ]}),
    new Paragraph({ alignment: center, spacing: { after: 0 }, children: [
      coverRun("Trần Phương Anh", 26),
      coverRun("             ", 26),
      coverRun("K23DTCN327", 26),
    ]}),
    new Paragraph({ alignment: center, spacing: { after: 0 }, children: [
      coverRun("Nguyễn Đức Minh", 26),
      coverRun("            ", 26),
      coverRun("K23DTCN380", 26),
    ]}),
    new Paragraph({ alignment: center, spacing: { after: 0 }, children: [
      coverRun("Phạm Như Phong", 26),
      coverRun("              ", 26),
      coverRun("K23DTCN385", 26),
    ]}),
    new Paragraph({ alignment: center, spacing: { after: 0 }, children: [
      coverRun("Nguyễn Ngọc Sơn", 26),
      coverRun("            ", 26),
      coverRun("K23DTCN397", 26),
    ]}),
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
      cell("Họ tên", { width: 2400, header: true, bold: true }),
      cell("Nhiệm vụ chi tiết", { width: 5666, header: true, bold: true }),
    ],
  });

  const members = [
    { name: "Trần Phương Anh", task: "Phân tích yêu cầu bài toán, xác định Actor. Kiểm thử chức năng, E2E testing. Viết báo cáo Chương I, V." },
    { name: "Nguyễn Đức Minh", task: "Vẽ sơ đồ UseCase tổng quát và chi tiết. Vẽ sơ đồ lớp thực thể (Class Diagram). Viết báo cáo Chương II." },
    { name: "Phạm Như Phong", task: "Thiết kế CSDL. Xây dựng giao diện Client và Admin. Viết Server Actions, API Routes. Triển khai Auth, Premium, deploy." },
    { name: "Nguyễn Ngọc Sơn", task: "Hỗ trợ vẽ sơ đồ UseCase chi tiết. Kiểm thử chức năng, test thủ công. Viết báo cáo Chương II, IV." },
  ];

  const dataRows = members.map((m, i) =>
    new TableRow({
      children: [
        cell(String(i + 1), { width: 600, center: true }),
        cell(m.name, { width: 2400 }),
        cell(m.task, { width: 5666 }),
      ],
    })
  );

  return [
    heading1("BẢNG PHÂN CÔNG NHIỆM VỤ"),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [600, 2400, 5666],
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
    numberedItem(4, "Triển khai mô hình premium: mua theo sách (book) với thanh toán mô phỏng."),
    numberedItem(5, "Tạo trải nghiệm giao diện hiện đại theo phong cách Modern Dark Theme."),
    numberedItem(6, "Áp dụng stack công nghệ hiện đại: Next.js 15, TypeScript, Tailwind CSS v4, Supabase (PostgreSQL, Auth, Storage)."),

    heading2("1.3. Phạm vi đề tài"),
    para("Bài thực hành tập trung vào việc thiết kế giao diện frontend và xây dựng backend API cho các chức năng cốt lõi. Hệ thống được phát triển trên nền tảng web sử dụng Next.js 15 App Router, TypeScript, Supabase làm Backend-as-a-Service."),
    para([bold("Trong phạm vi triển khai (3 tính năng cốt lõi):")]),
    bullet("Tính năng 1 — Quản lý nội dung sách: CRUD sách, chương, danh mục, upload PDF/Markdown, xuất bản."),
    bullet("Tính năng 2 — Đọc sách trực tuyến: PDF viewer, Markdown renderer, tìm kiếm, lọc danh mục, lưu tiến độ đọc."),
    bullet("Tính năng 3 — Premium và thanh toán: paywall, mua sách premium (mô phỏng), mở khóa nội dung, thư viện đã mua."),
    bullet("Hạ tầng nền: xác thực (Supabase Auth), phân quyền RBAC (Admin, Author, Reader, Guest), middleware bảo vệ route."),
    para([bold("Ngoài phạm vi:")]),
    bullet("Module Subscribe tác giả (follow/unfollow)."),
    bullet("Module Đánh giá và nhận xét sách."),
    bullet("Dashboard thống kê nâng cao cho Admin."),
    bullet("Mua theo từng chương (chỉ hỗ trợ mua toàn bộ sách)."),
    bullet("Quy trình phê duyệt sách nội bộ (Approval flow)."),
    bullet("Gợi ý sách bằng AI, DRM bảo vệ bản quyền, kiến trúc microservices."),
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

    bullet("Khách (Guest): là đối tượng chưa đăng nhập, có thể duyệt danh sách sách, tìm kiếm, xem thông tin sách và đọc các chương miễn phí hoặc xem trước (preview). Guest không thể mua nội dung premium."),
    bullet("Độc giả (Reader): là người dùng đã đăng ký và đăng nhập. Reader được phép đọc toàn bộ nội dung miễn phí, mua sách premium, xem thư viện đã mua, và quản lý thông tin cá nhân."),
    bullet("Tác giả (Author): là người dùng có vai trò sáng tạo nội dung. Author có thể tạo và quản lý sách, soạn thảo chương (Markdown/PDF), thiết lập chế độ premium, xuất bản sách, và quản lý hồ sơ tác giả."),
    bullet("Quản trị viên (Admin): là actor có quyền cao nhất trong hệ thống. Admin chịu trách nhiệm quản lý tài khoản người dùng, phân quyền, quản lý danh mục sách, và CRUD sách/chương tổng thể."),

    // ===== b) Yêu cầu chức năng =====
    para([bold("b) Yêu cầu chức năng")], { noIndent: true }),
    para("Hệ thống được thiết kế với 3 tính năng cốt lõi và 1 hạ tầng nền, tập trung vào vòng đời: tạo nội dung → bán nội dung → đọc nội dung."),

    numberedItem(1, "Hạ tầng nền — Xác thực và phân quyền."),
    bullet("Đăng ký tài khoản bằng email và mật khẩu qua Supabase Auth."),
    bullet("Đăng nhập / Đăng xuất, quản lý session JWT."),
    bullet("Phân quyền RBAC với 3 roles: ADMIN, AUTHOR, READER. Guest là trạng thái chưa đăng nhập."),
    bullet("Middleware bảo vệ routes /admin/* và routes yêu cầu đăng nhập."),
    bullet("Row Level Security (RLS) tại tầng database."),

    numberedItem(2, "Tính năng 1 — Quản lý nội dung sách."),
    bullet("Author tạo sách mới với metadata: title, slug, mô tả, ảnh bìa, chế độ premium."),
    bullet("Soạn thảo chương theo định dạng Markdown hoặc upload PDF."),
    bullet("Đánh dấu chương miễn phí (free preview) cho sách premium."),
    bullet("Thiết lập chế độ premium: FREE hoặc PREMIUM (2 chế độ)."),
    bullet("Xuất bản / Hủy xuất bản sách."),
    bullet("Admin CRUD danh mục, gán N-N danh mục cho sách."),
    bullet("Admin quản lý users: xem danh sách, đổi role, khóa tài khoản."),

    numberedItem(3, "Tính năng 2 — Đọc sách trực tuyến."),
    bullet("Duyệt danh sách sách đã xuất bản, tìm kiếm theo từ khóa, lọc theo danh mục."),
    bullet("Xem chi tiết sách: metadata, tác giả, danh sách chương."),
    bullet("Render chương Markdown bằng Markdown renderer với dark mode."),
    bullet("Hiển thị chương PDF bằng PDF viewer tích hợp."),
    bullet("Kiểm tra quyền truy cập: miễn phí → cho đọc, premium chưa mua → paywall."),
    bullet("Lưu tiến độ đọc (reading progress) cho Reader đã đăng nhập."),

    numberedItem(4, "Tính năng 3 — Premium và thanh toán."),
    bullet("Hiển thị paywall khi Reader truy cập nội dung premium chưa mua."),
    bullet("Mua sách premium qua mock payment (1-click mô phỏng)."),
    bullet("Tạo Purchase record và mở khóa toàn bộ chương premium sau khi mua."),
    bullet("Xem thư viện sách đã mua."),
    bullet("Guest được chuyển hướng đăng nhập trước khi mua."),

    // ===== c) Mô tả chi tiết từng tính năng =====
    para([bold("c) Mô tả chi tiết từng tính năng")], { noIndent: true }),

    heading3("Hạ tầng nền: Xác thực & Phân quyền"),
    para("Người dùng cần có khả năng tạo tài khoản và đăng nhập an toàn để truy cập hệ thống. Hạ tầng nền đảm bảo:"),
    bullet("Guest có thể đăng ký tài khoản Reader bằng email và mật khẩu qua Supabase Auth."),
    bullet("Đăng nhập/đăng xuất với session JWT tự động, bảo mật phiên làm việc."),
    bullet("Phân quyền theo vai trò (RBAC): ADMIN quản trị toàn bộ, AUTHOR quản lý sách của mình, READER đọc và mua sách."),
    bullet("Middleware bảo vệ route: chỉ ADMIN truy cập /admin/*, các trang nhạy cảm yêu cầu đăng nhập."),

    heading3("Tính năng 1: Quản lý Nội dung Sách"),
    para("Tác giả cần công cụ tạo và quản lý nội dung sách. Admin bổ sung quản lý tổng thể. Tính năng này bao gồm:"),
    bullet("Author tạo sách mới với metadata: title, slug (tự động), mô tả, ảnh bìa, chế độ premium (FREE/PREMIUM)."),
    bullet("Soạn thảo chương sách theo Markdown (trình soạn thảo trực tiếp) hoặc upload file PDF."),
    bullet("Đánh dấu chương là free preview (is_free_preview) để thu hút người đọc."),
    bullet("Quản lý thứ tự chương, sắp xếp nội dung."),
    bullet("Xuất bản / hủy xuất bản sách (sách cần ít nhất 1 chương để xuất bản)."),
    bullet("Admin CRUD danh mục phân loại sách, gán nhiều danh mục cho một sách (N-N)."),
    bullet("Admin quản lý người dùng: xem danh sách, đổi role, khóa/mở tài khoản."),
    bullet("Upload ảnh bìa và file PDF lên Supabase Storage."),
    bullet("Author quản lý hồ sơ tác giả: bút danh, tiểu sử, ảnh đại diện."),

    heading3("Tính năng 2: Đọc sách Online"),
    para("Độc giả mong muốn đọc sách trực tuyến mượt mà, với nội dung được bảo vệ theo quyền truy cập. Tính năng này cung cấp:"),
    bullet("Duyệt danh sách sách đã xuất bản trên trang chủ dạng grid/card."),
    bullet("Tìm kiếm sách theo từ khóa (title, description) với phân trang."),
    bullet("Lọc sách theo danh mục qua dropdown/sidebar."),
    bullet("Trang chi tiết sách: metadata, tác giả, danh sách chương với icon miễn phí/premium."),
    bullet("Render chương Markdown bằng react-markdown + rehype, hỗ trợ dark mode."),
    bullet("Hiển thị chương PDF bằng PDF viewer tích hợp (react-pdf), hỗ trợ zoom và phân trang."),
    bullet("Kiểm tra quyền truy cập: chương miễn phí → cho đọc, chương premium chưa mua → paywall."),
    bullet("Lưu tiến độ đọc (reading progress): chương cuối, phần trăm hoàn thành."),
    bullet("Gợi ý chương kế tiếp để reader tiếp tục đọc."),

    heading3("Tính năng 3: Premium & Thanh toán"),
    para("Độc giả muốn mua nội dung premium đơn giản. Tính năng thanh toán (mô phỏng) xử lý:"),
    bullet("Hiển thị paywall khi Reader truy cập chương premium chưa mua: thông tin sách, giá, nút Mua ngay."),
    bullet("Mock payment: Reader bấm Mua ngay → hệ thống tạo Purchase (status = COMPLETED) ngay lập tức."),
    bullet("Mở khóa toàn bộ chương premium của sách sau khi mua thành công."),
    bullet("Trang Thư viện của tôi: danh sách sách đã mua với link tiếp tục đọc."),
    bullet("Guest gặp paywall → chuyển hướng đăng nhập trước khi cho phép mua."),
    bullet("Ngăn mua trùng: kiểm tra Purchase tồn tại trước khi tạo mới."),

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
    { name: "purchases", desc: "Giao dịch mua sách premium", fields: "id, user_id, book_id, amount_cents, status, currency" },
    { name: "reading_progress", desc: "Tiến độ đọc sách", fields: "id, user_id, book_id, chapter_id, percent, last_read_at" },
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
    para([bold("Quan hệ 1-N: "), run("author_profiles → books, books → chapters, profiles → purchases, profiles → reading_progress.")]),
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
        ucRow("Mô tả ngắn gọn", "Use Case cho phép Độc giả mua sách premium thông qua thanh toán mô phỏng (1-click) để mở khóa toàn bộ nội dung premium."),
        ucRow("Tiền điều kiện", ucLines([
          "- Độc giả đã đăng nhập hệ thống.",
          "- Sách ở chế độ PREMIUM.",
          "- Độc giả chưa mua sách này.",
        ])),
        ucRow("Luồng chính", ucLines([
          '1. Độc giả truy cập chương premium, hệ thống hiển thị paywall.',
          '2. Độc giả bấm nút "Mua ngay".',
          "3. Hệ thống tạo Purchase record (status = COMPLETED).",
          "4. Mở khóa toàn bộ chương premium của sách.",
          "5. Hiển thị thông báo thành công.",
          "6. Chuyển hướng đến nội dung chương.",
        ])),
        ucRow("Ngoại lệ", ucLines([
          "E1: Độc giả đã mua sách → Thông báo đã mua, cho đọc.",
          "E2: Guest bấm Mua → Chuyển hướng đăng nhập, quay lại sau.",
          "E3: Lỗi hệ thống → Thông báo lỗi, không tạo Purchase.",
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

    heading3("3.4.2. Server Actions — Quản lý sách"),
    para("Server Actions giúp thực thi logic nghiệp vụ trực tiếp trên server, giảm thiểu API boilerplate. Ví dụ với hàm createBook:"),
    bullet("Validate input data (title, description, format_type)."),
    bullet("Tự động generate slug từ title."),
    bullet("Upload ảnh bìa lên dịch vụ lưu trữ file."),
    bullet("Insert record vào bảng books."),
    bullet("Revalidate cache path /admin/books."),
    para("Tương tự, updateBook, deleteBook, publishBook, unpublishBook được xây dựng với cùng pattern xử lý lỗi và revalidation."),

    heading3("3.4.3. API Route — Tìm kiếm sách"),
    para("API endpoint GET /api/books xử lý tìm kiếm và phân trang:"),
    bullet("Hỗ trợ query parameters: q (từ khóa), category, page, limit."),
    bullet("Tìm kiếm không phân biệt hoa thường trên title, description."),
    bullet("Lọc theo danh mục qua bảng liên kết book_categories."),
    bullet("Phân trang với range query, trả về tổng số kết quả trong header."),

    heading3("3.4.4. Premium Access Control"),
    para("Logic kiểm tra quyền truy cập premium được triển khai ở tầng server:"),
    bullet("checkChapterAccess(userId, bookId, chapterId): kiểm tra chương có is_free_preview không, hoặc sách có premium_mode = FREE, hoặc user đã có Purchase COMPLETED cho sách."),
    bullet("Sách FREE: tất cả chương đều truy cập được."),
    bullet("Sách PREMIUM: chương có is_free_preview = true cho đọc miễn phí, các chương khác yêu cầu Purchase."),
    bullet("Mở khóa nội dung chỉ khi có bản ghi Purchase hợp lệ (status = COMPLETED) cho cả sách."),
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
    bullet("Trang chủ hiển thị sách mới, duyệt theo danh mục."),
    bullet("Trang chi tiết sách: mô tả, thông tin tác giả, danh sách chương (icon miễn phí/premium), nút mua."),
    bullet("Đọc sách online: PDF viewer và Markdown renderer, dark mode, lưu tiến độ đọc."),
    bullet("Tìm kiếm sách theo từ khóa, lọc theo danh mục, phân trang."),
    bullet("Đăng ký/đăng nhập, phân quyền RBAC."),
    bullet("Mua sách premium với mock payment (1-click), xem thư viện đã mua."),
    bullet("Paywall hiển thị khi truy cập nội dung premium chưa mua."),

    heading3("Phía Admin (Quản trị)"),
    bullet("Quản lý sách: CRUD đầy đủ, upload cover + PDF, xuất bản/hủy xuất bản."),
    bullet("Quản lý chương: thêm/sửa/xóa chương, sắp xếp thứ tự, soạn thảo Markdown."),
    bullet("Quản lý danh mục: tạo/sửa/xóa, gán sách vào nhiều danh mục."),
    bullet("Quản lý người dùng: xem danh sách, đổi role, khóa tài khoản."),

    heading2("4.2. Đánh giá"),
    heading3("Ưu điểm"),
    bullet("Giao diện hiện đại với chế độ tối, responsive trên nhiều kích cỡ màn hình."),
    bullet("Kiến trúc MVC rõ ràng, tách biệt giữa giao diện, logic xử lý và dữ liệu."),
    bullet("TypeScript kiểm tra kiểu dữ liệu xuyên suốt từ CSDL đến giao diện."),
    bullet("Bảo mật đa lớp: xác thực, RLS tại tầng CSDL, middleware bảo vệ trang."),
    bullet("Server Actions giúp xử lý logic nghiệp vụ trực tiếp trên server, giảm code API."),

    heading3("Hạn chế"),
    bullet("Chưa tích hợp cổng thanh toán thực tế (hiện ở chế độ mô phỏng 1-click)."),
    bullet("Chưa hỗ trợ mua theo từng chương (chỉ mua cả sách)."),
    bullet("Chưa có module đánh giá/nhận xét sách và theo dõi tác giả (đã loại khỏi scope)."),
    bullet("Chưa có dashboard thống kê nâng cao cho Admin."),
    bullet("Chưa hỗ trợ đọc offline hoặc đồng bộ tiến độ giữa nhiều thiết bị."),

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
          ["Quản lý sách CRUD", "Hoàn thành", "Admin + Author"],
          ["Đọc sách online (PDF/MD)", "Hoàn thành", "PDF viewer + Markdown renderer"],
          ["Xác thực & Phân quyền", "Hoàn thành", "Supabase Auth + RBAC"],
          ["Premium (mua cả sách)", "Hoàn thành", "Mock payment + paywall"],
          ["Tìm kiếm & Lọc", "Hoàn thành", "Keyword + category filter"],
          ["Tiến độ đọc", "Hoàn thành", "Reading progress per book"],
          ["Admin CRUD cơ bản", "Hoàn thành", "Sách + danh mục + users"],
          ["Mua theo chương", "Ngoài scope", "Chỉ giữ mua cả sách"],
          ["Subscribe tác giả", "Ngoài scope", "Không thuộc phạm vi bài toán"],
          ["Đánh giá sách", "Ngoài scope", "Không thuộc phạm vi bài toán"],
          ["Thanh toán thực tế", "Ngoài scope", "Hiện ở chế độ mock"],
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
    para("Qua quá trình thực hiện bài tập lớn, nhóm đã hoàn thành việc phân tích, thiết kế và triển khai hệ thống quản lý thư viện sách e-book bao gồm 3 tính năng cốt lõi và hạ tầng nền. Hệ thống được xây dựng theo mô hình MVC trên nền tảng Next.js và PostgreSQL."),
    para("Các kết quả đạt được:"),
    bullet("Hệ thống cung cấp đủ 3 tính năng chính: Quản lý nội dung sách, Đọc sách online, Premium & Thanh toán."),
    bullet("Xây dựng luồng thao tác hoàn chỉnh: Tác giả tạo sách → Độc giả duyệt → Thanh toán (mô phỏng) → Đọc sách."),
    bullet("Giao diện responsive, hỗ trợ chế độ tối cho trải nghiệm đọc sách."),
    bullet("Kiến trúc MVC rõ ràng, dễ bảo trì và mở rộng."),
    bullet("Bảo mật đa lớp: xác thực, RLS tại tầng CSDL, middleware bảo vệ trang."),

    heading2("5.2. Bài học kinh nghiệm"),
    bullet("Lập kế hoạch thiết kế database cẩn thận trước khi code giúp giảm thiểu refactoring."),
    bullet("Server Actions giúp đơn giản hóa việc xử lý logic nghiệp vụ so với viết API riêng."),
    bullet("PostgreSQL với Row Level Security giúp kiểm soát quyền truy cập dữ liệu hiệu quả, đặc biệt trong access control premium content."),
    bullet("TypeScript strict mode phát hiện lỗi sớm, giảm lỗi khi chạy thực tế."),
    bullet("Tailwind CSS kết hợp shadcn/ui giúp xây dựng giao diện nhanh."),
    bullet("Phân công rõ ràng theo tính năng giúp làm việc nhóm hiệu quả."),

    heading2("5.3. Hướng phát triển"),
    para("Để nâng cấp hệ thống lên phiên bản production-ready, nhóm đề xuất các hướng phát triển:"),
    bullet("Tích hợp cổng thanh toán thực tế (Stripe, VNPay) thay thế mock payment hiện tại."),
    bullet("Mở rộng chế độ premium: hỗ trợ mua theo từng chương (CHAPTER_PREMIUM) bên cạnh mua cả sách."),
    bullet("Thêm module đánh giá & nhận xét sách (rating 1-5 sao, review text)."),
    bullet("Thêm module theo dõi tác giả (subscribe/follow) để Reader nhận cập nhật sách mới."),
    bullet("Admin Dashboard nâng cao: thống kê doanh thu, lượt đọc, biểu đồ trực quan."),
    bullet("AI Recommendation Engine: gợi ý sách dựa trên hành vi đọc, sở thích."),
    bullet("Đọc offline với Service Worker, đồng bộ tiến độ khi có mạng."),
    bullet("Hỗ trợ thêm định dạng EPUB."),
    bullet("Triển khai CI/CD pipeline và bộ test tự động."),
    bullet("Phát triển ứng dụng di động sử dụng cùng backend."),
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


// ============== MỤC LỤC THỦ CÔNG ==============
function manualTOC() {
  const tocEntry = (text, level = 1) => {
    const indent = level === 1 ? 0 : level === 2 ? 480 : 960;
    const fontSize = level === 1 ? FONT_SIZE : 24;
    const isBold = level === 1;
    return new Paragraph({
      spacing: { after: level === 1 ? 120 : 80, line: 300 },
      indent: { left: indent },
      children: [new TextRun({ text, font: FONT, size: fontSize, bold: isBold })],
    });
  };

  return [
    heading1("MỤC LỤC"),

    tocEntry("BẢNG PHÂN CÔNG NHIỆM VỤ"),

    tocEntry("I. MỞ ĐẦU"),
    tocEntry("1.1. Lý do chọn đề tài", 2),
    tocEntry("1.2. Mục tiêu đề tài", 2),
    tocEntry("1.3. Phạm vi đề tài", 2),

    tocEntry("II. PHÂN TÍCH THIẾT KẾ"),
    tocEntry("2.1. Mô tả chức năng hệ thống", 2),
    tocEntry("a) Phân tích và xác định Actor", 3),
    tocEntry("b) Yêu cầu chức năng", 3),
    tocEntry("c) Mô tả chi tiết từng tính năng", 3),
    tocEntry("d) Biểu đồ Usecase tổng quát", 3),
    tocEntry("2.2. Thiết kế cơ sở dữ liệu", 2),
    tocEntry("2.3. Đặc tả Use Case", 2),
    tocEntry("UC-01: Đăng ký tài khoản", 3),
    tocEntry("UC-02: Đọc sách online", 3),
    tocEntry("UC-03: Mua sách/chương premium", 3),

    tocEntry("III. TRIỂN KHAI"),
    tocEntry("3.1. Công nghệ sử dụng", 2),
    tocEntry("3.2. Kiến trúc hệ thống", 2),
    tocEntry("3.3. Cấu trúc thư mục", 2),
    tocEntry("3.4. Code tiêu biểu", 2),

    tocEntry("IV. KẾT QUẢ VÀ ĐÁNH GIÁ"),
    tocEntry("4.1. Kết quả đạt được", 2),
    tocEntry("4.2. Đánh giá", 2),
    tocEntry("4.3. So sánh với yêu cầu ban đầu", 2),

    tocEntry("V. KẾT LUẬN"),
    tocEntry("5.1. Tổng kết", 2),
    tocEntry("5.2. Bài học kinh nghiệm", 2),
    tocEntry("5.3. Hướng phát triển", 2),

    tocEntry("TÀI LIỆU THAM KHẢO"),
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
          ...manualTOC(),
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
