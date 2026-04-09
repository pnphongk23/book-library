/**
 * Final aggressive cleanup v3 — strip ALL wikipedia junk before real content
 * Strategy: For each chapter, find the first real Vietnamese paragraph and cut everything before it
 *
 * Run: ./node_modules/.bin/tsx scripts/cleanup-chapters-v3.ts
 */
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://njbblqqxwyinoenynodd.supabase.co";
const SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5qYmJscXF4d3lpbm9lbnlub2RkIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzU1NjQ2NCwiZXhwIjoyMDg5MTMyNDY0fQ.l4gM0794h3wVa9vlXck7OgQTcOzlBnWHS7R7QrhL6ws";

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const BOOK_IDS = [
  "9d15e2b5-b7d9-4e3b-9aac-9e34aaa7c08d", // 1984
  "2c002760-48cd-43d1-95c5-6cdea6b30df0", // Giết Con Chim Nhại
  "42d0f148-d97e-442d-aec9-a66a943e692a", // Trăm Năm Cô Đơn
  "dab81a59-f977-47fb-beb4-3e2b8210a693", // Đại Gia Gatsby
  "debf58b0-9304-43ec-a502-12799f0ecac1", // Xứ Cát
  "bc72a0c0-d711-42d0-a040-dbac5f48f750", // Anh Chàng Hobbit
  "8a000c4e-b786-4fa0-88cb-5a884cf1bb7f", // Đấu Trường Sinh Tử
  "b0d8bdd9-c62b-444c-b3e9-fad800153131", // Harry Potter
  "7ed233f5-d083-4ce9-a5a8-35f875d85b34", // Kiêu Hãnh Và Định Kiến
];
// Skip Kẻ Trộm Sách - agent is handling that

function isJunkLine(line: string): boolean {
  const t = line.trim();
  if (t.length === 0) return true;

  // Wikipedia navigation/UI patterns
  const junkPatterns = [
    /^Công cụ$/,
    /^Tác vụ$/,
    /^In và xuất$/,
    /^Giao diện$/,
    /^Chung$/,
    /^Tìm kiếm$/,
    /^\*\s+(Đọc|Xem mã nguồn|Xem lịch sử)/,
    /&action=(edit|history)/,
    /&oldid=/,
    /^Thay đổi liên quan/,
    /^Liên kết thường trực/,
    /^Mở rộng tất cả/,
    /^Tạo một quyển sách/,
    /^Tải dưới dạng PDF/,
    /^Wikimedia Commons/,
    /^\* \* \*$/,
    /^---$/,
    /^\*\s*$/,
    /^- \[x?\]/,
    /^Tìm kiếm Tìm kiếm/,
    /^\*\s+Quyên góp/,
    /^\*\s+Tạo tài khoản/,
    /^\*\s+Đăng nhập/,
    /^\*\s+Hướng dẫn/,
    /^\*\s+Giới thiệu Wikipedia/,
    /^\*\s+Cộng đồng/,
    /^\*\s+Thảo luận chung/,
    /^\*\s+Giúp sử dụng/,
    /^\*\s+Liên lạc/,
    /^\*\s+Tải lên tập tin/,
    /^\*\s+Thay đổi gần đây/,
    /^\*\s+Báo lỗi nội dung/,
    /^Tương tác/,
    /^Công cụ cá nhân/,
    /^Bách khoa toàn thư mở Wikipedia/,
    /^Chúc mừng sinh nhật Wikipedia/,
    /wikipedia\.org/i,
    /wikimedia\.org/i,
    /wikidata\.org/i,
    /wiktionary\.org/i,
    /wikibooks\.org/i,
    /wikiquote\.org/i,
    /wikisource\.org/i,
    /wikivoyage\.org/i,
    /worldcat\.org/,
    /^OCLC\s/,
    /^Phân loại LC\s/,
    /^\|\s*(---|Tác giả|Quốc gia|Ngôn ngữ|Thể loại|Nhà xuất bản|Ngày phát hành|OCLC|Phân loại|Thông tin sách|Bìa ấn bản)/,
    /^\|\s*---/,
    /^\| --- \|$/,
    /^\|  Bìa/,
    /^\| Nineteen/,
    /^#cite_note/,
    /^\*\s+Khoản mục Wikidata/,
    /^\*\s+Các liên kết đến đây/,
    /^\*\s+Bản để in ra/,
    /^\*\s+Thông tin trang/,
    /^\*\s+Tạo URL rút gọn/,
    /^\*\s+Chuyển sang bộ phân tích/,
    /^Tại dự án khác/,
    /^Gõ tiếng Việt/,
    /^\*\s+Tự động \[F9\]/,
    /^\*\s+Telex/,
    /^\*\s+VNI/,
    /^\*\s+VIQR/,
    /^\*\s+Tắt \[F12\]/,
    /^Bỏ dấu kiểu cũ/,
    /^Đúng chính tả/,
    /alt-[a-z]\]/,
    /^Hiện\/ẩn mục/,
    /^Đóng mở mục lục/,
    /^\d+ ngôn ngữ/,
    /^\*\s+\[abstract:/,
    /^Nội dung trang không được hỗ trợ/,
    /^\*\s+Bài viết$/,
    /^\*\s+Thảo luận$/,
    /^\*\s+Tiếng Việt$/,
    /^\*\s+Tạo$/,
    /^\*\s+Tạo mã nguồn/,
    /^\*\s+Làm mới/,
    /^Công cụ Công cụ/,
    /^Đọc\)$/,
    /^Xem mã nguồn/,
    /^Xem lịch sử/,
  ];

  for (const p of junkPatterns) {
    if (p.test(t)) return true;
  }

  return false;
}

function isRealContentLine(line: string): boolean {
  const t = line.trim();
  if (t.length < 30) return false; // Too short to be real content

  // Must contain Vietnamese characters or be a markdown heading with Vietnamese text
  const hasVietnamese = /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i.test(t);
  const hasEnglishContent = /^[A-Z_*].*[.!?:,]/.test(t) && t.length > 50;

  if (!hasVietnamese && !hasEnglishContent) return false;

  // Must NOT contain wiki URLs
  if (/wiki[a-z]*\.org/i.test(t)) return false;
  if (/&(action|oldid)=/.test(t)) return false;

  return true;
}

function smartClean(content: string, chapterTitle: string): string {
  const lines = content.split("\n");

  // Step 1: Find the chapter title
  let titleIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === `# ${chapterTitle}`) {
      titleIdx = i;
      break;
    }
  }

  // Step 2: Find the first real content line after title
  let contentStartIdx = titleIdx >= 0 ? titleIdx + 1 : 0;
  for (let i = contentStartIdx; i < lines.length; i++) {
    if (isRealContentLine(lines[i])) {
      contentStartIdx = i;
      break;
    }
  }

  // Step 3: Build cleaned content
  const cleanedLines: string[] = [`# ${chapterTitle}`, ""];

  for (let i = contentStartIdx; i < lines.length; i++) {
    const line = lines[i];
    const t = line.trim();

    // Skip junk lines
    if (isJunkLine(line) && t.length > 0) continue;

    // Skip lines that are Wikipedia table markup
    if (/^\|.*\|$/.test(t)) continue;

    // Skip short lines that look like fragments
    if (t.length > 0 && t.length < 10 && !/^#{1,6}\s/.test(t) && !/^\*\*/.test(t)) continue;

    // Clean remaining wiki artifacts from the line
    let cleaned = line;
    // Remove citation refs like #cite_note-5)
    cleaned = cleaned.replace(/#cite_note[^)]*\)/g, "");
    // Remove reference numbers [1], [2], etc.
    cleaned = cleaned.replace(/\[\d+\]/g, "");
    // Remove orphaned parentheses from removed links
    cleaned = cleaned.replace(/\(https?:\/\/[^)]*\)/g, "");
    // Remove wiki-style links but keep text
    cleaned = cleaned.replace(/\[([^\]]+)\]\(https?:\/\/[^)]*\)/g, "$1");
    // Remove empty parentheses
    cleaned = cleaned.replace(/\(\s*\)/g, "");
    // Remove "sửa | sửa mã nguồn"
    cleaned = cleaned.replace(/\[sửa \| sửa mã nguồn\]/g, "");
    cleaned = cleaned.replace(/\[sửa\]/g, "");
    // Remove image markup
    cleaned = cleaned.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
    // Remove leftover wiki tooltip text
    cleaned = cleaned.replace(/"[^"]*"\)/g, "");
    // Clean double spaces
    cleaned = cleaned.replace(/  +/g, " ");

    cleanedLines.push(cleaned);
  }

  // Step 4: Remove footer sections
  let result = cleanedLines.join("\n");
  const footerPatterns = [
    /\n## Xem thêm[\s\S]*$/,
    /\n## Tham khảo[\s\S]*$/,
    /\n## Liên kết ngoài[\s\S]*$/,
    /\n## Chú thích[\s\S]*$/,
    /\n## References[\s\S]*$/,
    /\nLấy từ "[\s\S]*$/,
    /\nThể loại:[\s\S]*$/,
    /\nCategories:[\s\S]*$/,
    /\n\*\s+Chính sách quyền riêng tư[\s\S]*$/,
    /\n\*\s+Giới thiệu Wikipedia[\s\S]*$/m,
  ];
  for (const p of footerPatterns) {
    result = result.replace(p, "");
  }

  // Step 5: Final cleanup
  result = result.replace(/\n{3,}/g, "\n\n");
  result = result.trim();

  return result;
}

async function main() {
  console.log("🧹 Smart cleanup v3 for all crawled books...\n");

  let updated = 0;
  let errors = 0;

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
      if (!ch.content_markdown || ch.content_markdown.trim().length === 0) {
        console.log(`  ⏩ ${ch.title} (empty, waiting for agent)`);
        continue;
      }

      const cleaned = smartClean(ch.content_markdown, ch.title);

      // Check if content is meaningful after cleaning
      const withoutTitle = cleaned.replace(/^#[^\n]+\n*/, "").trim();
      if (withoutTitle.length < 50) {
        console.log(`  ⚠️  ${ch.title} → too short after cleanup (${withoutTitle.length} chars)`);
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
        console.log(`  ⏩ ${ch.title} (already clean)`);
      }
    }
  }

  console.log(`\n📊 Done! ${updated} updated, ${errors} errors`);
}

main().catch(console.error);
