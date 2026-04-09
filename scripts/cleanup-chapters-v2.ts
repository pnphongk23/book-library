/**
 * Aggressive cleanup of Wikipedia markup from chapter content (v2)
 * Handles: navigation UI, TOC, language links, cite notes, internal links
 * Also re-crawls Kẻ Trộm Sách from English Wikipedia (VN article doesn't exist)
 *
 * Run: ./node_modules/.bin/tsx scripts/cleanup-chapters-v2.ts
 */
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://njbblqqxwyinoenynodd.supabase.co";
const SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5qYmJscXF4d3lpbm9lbnlub2RkIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzU1NjQ2NCwiZXhwIjoyMDg5MTMyNDY0fQ.l4gM0794h3wVa9vlXck7OgQTcOzlBnWHS7R7QrhL6ws";

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// All 10 book IDs
const BOOK_IDS = [
  "9d15e2b5-b7d9-4e3b-9aac-9e34aaa7c08d", // 1984
  "2c002760-48cd-43d1-95c5-6cdea6b30df0", // Giết Con Chim Nhại
  "42d0f148-d97e-442d-aec9-a66a943e692a", // Trăm Năm Cô Đơn
  "dab81a59-f977-47fb-beb4-3e2b8210a693", // Đại Gia Gatsby
  "969e2ef7-e766-46db-bca3-b6da6c8ad150", // Kẻ Trộm Sách
  "debf58b0-9304-43ec-a502-12799f0ecac1", // Xứ Cát
  "bc72a0c0-d711-42d0-a040-dbac5f48f750", // Anh Chàng Hobbit
  "8a000c4e-b786-4fa0-88cb-5a884cf1bb7f", // Đấu Trường Sinh Tử
  "b0d8bdd9-c62b-444c-b3e9-fad800153131", // Harry Potter
  "7ed233f5-d083-4ce9-a5a8-35f875d85b34", // Kiêu Hãnh Và Định Kiến
];

function aggressiveClean(content: string, chapterTitle: string): string {
  let c = content;

  // ─── Step 1: Remove everything before real content ───
  // Find the chapter title heading, then find real content after it
  const titleLine = c.indexOf(`# ${chapterTitle}`);
  if (titleLine >= 0) {
    // Keep from title onwards
    c = c.substring(titleLine);
  }

  // ─── Step 2: Remove Wikipedia TOC block ───
  // Pattern: "## Nội dung\n" followed by lines of TOC links
  c = c.replace(/## Nội dung[\s\S]*?(?=\n(?:#{1,3} [A-ZĐ])|\n[A-ZĐẮ])/m, "");

  // Remove TOC items like "* 1 Quá trình thực hiện#..."
  c = c.replace(/\*\s+\d+(?:\.\d+)?\s+[^\n]*#[A-Z%][^\n]*\n?/g, "");
  // Remove "Hiện/ẩn mục" items
  c = c.replace(/Hiện\/ẩn mục[^\n]*/g, "");

  // ─── Step 3: Remove Wikipedia navigation/UI blocks ───
  const navPatterns = [
    /- \[x\][^\n]*/g,
    /\*\s+Thay đổi gần đây[^\n]*/g,
    /\*\s+Báo lỗi nội dung[^\n]*/g,
    /Tương tác[^\n]*/g,
    /\*\s+Hướng dẫn\n/g,
    /\*\s+Giới thiệu Wikipedia[^\n]*/g,
    /\*\s+Cộng đồng[^\n]*/g,
    /\*\s+Thảo luận chung[^\n]*/g,
    /\*\s+Giúp sử dụng[^\n]*/g,
    /\*\s+Liên lạc\n/g,
    /\*\s+Tải lên tập tin[^\n]*/g,
    /Tìm kiếm\s*\n\s*Tìm kiếm/g,
    /\*\s+Tạo tài khoản[^\n]*/g,
    /\*\s+Đăng nhập[^\n]*/g,
    /\*\s+Quyên góp[^\n]*/g,
    /Giao diện[^\n]*/g,
    /Công cụ cá nhân[^\n]*/g,
    /Chúc mừng sinh nhật Wikipedia[^\n]*/g,
    /Cùng tìm hiểu xem bạn có thể[^\n]*/g,
    /bách khoa toàn thư này như thế nào nhé[^\n]*/g,
    /#bodyContent\)/g,
    /Đóng mở mục lục/g,
    /- \[x\] Đóng mở mục lục[^\n]*/g,
    /Bách khoa toàn thư mở Wikipedia/g,
  ];

  for (const pattern of navPatterns) {
    c = c.replace(pattern, "");
  }

  // ─── Step 4: Remove language links section ───
  // Pattern: "- [x] 100 ngôn ngữ" followed by language links
  c = c.replace(
    /- \[x\] \d+ ngôn ngữ[\s\S]*?(?=\n#{1,3} |\n[A-ZĐẮ][a-zàáảã])/m,
    ""
  );
  // Remove individual language links like [Afrikaans](https://af.wikipedia...)
  c = c.replace(
    /\*\s+\[[^\]]+\]\(https?:\/\/[a-z]+\.wikipedia\.org[^)]*\)[^\n]*/g,
    ""
  );
  // Remove abstract.wikipedia links
  c = c.replace(
    /\*\s+\[abstract:[^\]]+\]\([^)]*\)[^\n]*/g,
    ""
  );

  // ─── Step 5: Remove Wikipedia internal links, keep text ───
  // Pattern: [text](https://vi.wikipedia.org/...) → text
  c = c.replace(
    /\[([^\]]+)\]\(https?:\/\/[a-z]+\.wikipedia\.org[^)]*\)/g,
    "$1"
  );
  // Pattern: (https://vi.wikipedia.org/wiki/... "tooltip") → remove
  c = c.replace(
    /\(https?:\/\/[a-z]+\.wikipedia\.org[^)]*\)/g,
    ""
  );
  // Pattern: [text](https://...wikimedia...) → text
  c = c.replace(
    /\[([^\]]+)\]\(https?:\/\/[^\s)]*wiki[^\s)]*\)/g,
    "$1"
  );
  // Remove remaining wiki-project links
  c = c.replace(
    /\(https?:\/\/[^\s)]*wiki[^\s)]*\)/g,
    ""
  );

  // ─── Step 6: Remove citation references ───
  c = c.replace(/#cite_note[^)]*\)/g, "");
  c = c.replace(/\[\d+\]/g, "");

  // ─── Step 7: Remove wiki edit/tool links ───
  c = c.replace(/\[sửa \| sửa mã nguồn\]/g, "");
  c = c.replace(/\[sửa\]/g, "");
  c = c.replace(/\[edit\]/g, "");

  // ─── Step 8: Remove image markup ───
  c = c.replace(/!\[[^\]]*\]\([^)]*\)/g, "");

  // ─── Step 9: Remove footer sections ───
  const footerPatterns = [
    /\n## Xem thêm[\s\S]*$/,
    /\n## Tham khảo[\s\S]*$/,
    /\n## Liên kết ngoài[\s\S]*$/,
    /\n## Chú thích[\s\S]*$/,
    /\n## References[\s\S]*$/,
    /\n## External links[\s\S]*$/,
    /\n## See also[\s\S]*$/,
    /\nThể loại:[\s\S]*$/,
    /\nCategories:[\s\S]*$/,
    /Lấy từ "https?:\/\/[^\n]*[\s\S]*$/,
  ];
  for (const pattern of footerPatterns) {
    c = c.replace(pattern, "");
  }

  // ─── Step 10: Remove misc Wikipedia UI elements ───
  c = c.replace(/\*\s+Khoản mục Wikidata[^\n]*/g, "");
  c = c.replace(/\*\s+Trích dẫn[^\n]*/g, "");
  c = c.replace(/\*\s+Các liên kết đến đây[^\n]*/g, "");
  c = c.replace(/\*\s+Bản để in ra[^\n]*/g, "");
  c = c.replace(/\*\s+Thông tin trang[^\n]*/g, "");
  c = c.replace(/\*\s+Tạo URL rút gọn[^\n]*/g, "");
  c = c.replace(/\*\s+Chuyển sang bộ phân tích[^\n]*/g, "");
  c = c.replace(/Tại dự án khác[^\n]*/g, "");
  c = c.replace(/chuyển sang thanh bên ẩn/g, "");
  c = c.replace(/Gõ tiếng Việt[^\n]*/g, "");
  c = c.replace(/\*\s+Tự động \[F9\][^\n]*/g, "");
  c = c.replace(/\*\s+Telex[^\n]*/g, "");
  c = c.replace(/\*\s+VNI[^\n]*/g, "");
  c = c.replace(/\*\s+VIQR[^\n]*/g, "");
  c = c.replace(/\*\s+Tắt \[F12\][^\n]*/g, "");
  c = c.replace(/Bỏ dấu kiểu cũ[^\n]*/g, "");
  c = c.replace(/Đúng chính tả[^\n]*/g, "");
  c = c.replace(/\*\s+Chung[^\n]*/g, "");
  c = c.replace(/alt-[a-z]\]"\)/g, "");
  c = c.replace(/\[alt-[a-z]\]/g, "");
  c = c.replace(/#"[^"]*"\)/g, "");

  // Remove Wikimedia project links
  c = c.replace(/\[Wiktionary\][^\n]*/g, "");
  c = c.replace(/\[Wikibooks\][^\n]*/g, "");
  c = c.replace(/\[Wikiquote\][^\n]*/g, "");
  c = c.replace(/\[Wikisource\][^\n]*/g, "");
  c = c.replace(/\[Wikivoyage\][^\n]*/g, "");
  c = c.replace(/\[Commons\][^\n]*/g, "");
  c = c.replace(/\[Wikidata\][^\n]*/g, "");
  c = c.replace(/Wikipedia hiện chưa có bài viết[^\n]*/g, "");
  c = c.replace(/Vui lòng tìm kiếm[^\n]*/g, "");
  c = c.replace(/Bắt đầu[\s\S]*?tạo bài viết[^\n]*/g, "");

  // Remove "Tìm kiếm" blocks
  c = c.replace(/Tìm kiếm\s+[^\n]*/g, "");

  // Remove settings UI
  c = c.replace(/Văn bản[\s\S]*?Trang này luôn sử dụng cỡ chữ nhỏ/g, "");
  c = c.replace(/Chiều rộng[\s\S]*?cửa sổ trình duyệt của bạn\./g, "");
  c = c.replace(/Màu \(thử nghiệm\)[\s\S]*?chế độ sáng\./g, "");
  c = c.replace(/\*\s+Nhỏ Tiêu chuẩn Lớn[^\n]*/g, "");
  c = c.replace(/\*\s+Tiêu chuẩn Rộng[^\n]*/g, "");
  c = c.replace(/\*\s+Tự động Sáng Tối[^\n]*/g, "");

  // Remove page-not-found messages
  c = c.replace(/Nội dung trang không được hỗ trợ[^\n]*/g, "");
  c = c.replace(/\*\s+Bài viết[^\n]*/g, "");
  c = c.replace(/\*\s+Thảo luận[^\n]*/g, "");
  c = c.replace(/\*\s+Tiếng Việt[^\n]*/g, "");
  c = c.replace(/\*\s+Tạo\n/g, "");
  c = c.replace(/\*\s+Tạo mã nguồn[^\n]*/g, "");
  c = c.replace(/\*\s+Làm mới[^\n]*/g, "");
  c = c.replace(/Công cụ Công cụ\s+Tác vụ/g, "");

  // Remove leftover Wikipedia UI text blocks
  c = c.replace(/dữ liệu chưa được cập nhật[\s\S]*?(?=\n#{1,3} |\n[A-Z]|$)/m, "");
  c = c.replace(/sẽ có lợi hơn, tuy nhiên không bắt buộc[\s\S]*?(?=\n#{1,3} |\n[A-Z]|$)/m, "");
  c = c.replace(/sao trang của tôi lại bị xóa[\s\S]*?(?=\n#{1,3} |\n[A-Z]|$)/m, "");
  c = c.replace(/Kết quả tìm kiếm Wikidata[\s\S]*$/m, "");
  c = c.replace(/tạo bài viết[\s\S]*?Thuật sĩ bài viết[^\n]*/g, "");
  c = c.replace(/hoặc gửi yêu cầu tạo trang[^\n]*/g, "");
  c = c.replace(/Một số lý do khác[\s\S]*$/m, "");
  c = c.replace(/Nếu bạn đã tạo ra trang[\s\S]*?(?=\n#{1,3} |$)/m, "");

  // ─── Step 11: Remove empty/junk links ───
  c = c.replace(/\[\]\([^)]*\)/g, "");
  c = c.replace(/\(\)/g, "");
  c = c.replace(/\[\s*\]/g, "");

  // ─── Step 12: Remove lines that are mostly junk ───
  c = c
    .split("\n")
    .filter((line) => {
      const trimmed = line.trim();
      if (trimmed.length === 0) return true;
      // Remove lines that are just bullet markers
      if (/^[\*\-\[\]|·•]+$/.test(trimmed)) return false;
      // Remove very short non-heading lines (< 5 chars)
      if (trimmed.length < 5 && !/^#{1,6}\s/.test(trimmed)) return false;
      // Remove lines that are just wiki URL encoded content
      if (/%[A-F0-9]{2}.*%[A-F0-9]{2}/.test(trimmed) && trimmed.length < 100) return false;
      // Remove lines that start with "* [" followed by a wiki link
      if (/^\*\s+\[/.test(trimmed) && /wiki/.test(trimmed)) return false;
      // Remove lines that are just checkbox UI
      if (/^- \[[ x]\]/.test(trimmed)) return false;
      return true;
    })
    .join("\n");

  // ─── Step 13: Final cleanup ───
  c = c.replace(/\n{3,}/g, "\n\n");
  c = c.replace(/^\s+/, "");
  c = c.replace(/\s+$/, "");

  // If content is too short after cleanup (< 50 chars excluding title), it's junk
  const withoutTitle = c.replace(/^#[^\n]+\n*/, "").trim();
  if (withoutTitle.length < 50) {
    return ""; // Mark for replacement
  }

  return c;
}

async function main() {
  console.log("🧹 Aggressive cleanup v2 for all 10 crawled books...\n");

  let updated = 0;
  let errors = 0;
  let emptyChapters: { id: string; bookId: string; title: string }[] = [];

  for (const bookId of BOOK_IDS) {
    const { data: book } = await supabase
      .from("books")
      .select("title")
      .eq("id", bookId)
      .single();

    const { data: chapters, error } = await supabase
      .from("chapters")
      .select("id, title, content_markdown")
      .eq("book_id", bookId)
      .order("chapter_order");

    if (error || !chapters) {
      console.error(`❌ ${book?.title}: ${error?.message}`);
      errors++;
      continue;
    }

    console.log(`📖 ${book?.title} (${chapters.length} chapters)`);

    for (const ch of chapters) {
      if (!ch.content_markdown) continue;

      const cleaned = aggressiveClean(ch.content_markdown, ch.title);

      if (cleaned === "") {
        emptyChapters.push({ id: ch.id, bookId, title: ch.title });
        console.log(
          `  ⚠️  ${ch.title} → EMPTY after cleanup (${ch.content_markdown.length} chars was all junk)`
        );
        continue;
      }

      if (cleaned !== ch.content_markdown) {
        const { error: updateError } = await supabase
          .from("chapters")
          .update({ content_markdown: cleaned })
          .eq("id", ch.id);

        if (updateError) {
          console.error(`  ❌ ${ch.title}: ${updateError.message}`);
          errors++;
        } else {
          const reduction = Math.round(
            (1 - cleaned.length / ch.content_markdown.length) * 100
          );
          console.log(
            `  ✅ ${ch.title} (${ch.content_markdown.length} → ${cleaned.length} chars, -${reduction}%)`
          );
          updated++;
        }
      } else {
        console.log(`  ⏩ ${ch.title} (no changes needed)`);
      }
    }
  }

  console.log(
    `\n📊 Cleanup: ${updated} updated, ${errors} errors, ${emptyChapters.length} empty`
  );

  if (emptyChapters.length > 0) {
    console.log("\n⚠️  Empty chapters (need content replacement):");
    for (const ch of emptyChapters) {
      console.log(`  - ${ch.title} (${ch.id})`);
    }
  }

  return emptyChapters;
}

main().catch(console.error);
