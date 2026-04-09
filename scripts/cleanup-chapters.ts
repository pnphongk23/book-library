/**
 * Clean up Wikipedia markup from chapter content
 * Chạy: ./node_modules/.bin/tsx scripts/cleanup-chapters.ts
 */
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://njbblqqxwyinoenynodd.supabase.co";
const SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5qYmJscXF4d3lpbm9lbnlub2RkIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzU1NjQ2NCwiZXhwIjoyMDg5MTMyNDY0fQ.l4gM0794h3wVa9vlXck7OgQTcOzlBnWHS7R7QrhL6ws";

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// IDs of the 10 books we just seeded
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

function cleanWikiMarkup(content: string): string {
  let c = content;

  // Remove Wikipedia navigation/UI elements
  c = c.replace(/# .+ – Wikipedia tiếng Việt\n/g, "");
  c = c.replace(/\[Bước tới nội dung\]\([^)]+\)/g, "");
  c = c.replace(/- \[x\] Bảng chọn chính[\s\S]*?Điều hướng/g, "");
  c = c.replace(/\*\s+\[Trang Chính\]\([^)]+\)[^*]*/g, "");
  c = c.replace(/\*\s+\[Nội dung chọn lọc\]\([^)]+\)[^*]*/g, "");
  c = c.replace(/\*\s+\[Bài viết ngẫu nhiên\]\([^)]+\)[^*]*/g, "");

  // Remove wiki edit links
  c = c.replace(/\[sửa \| sửa mã nguồn\]/g, "");
  c = c.replace(/\[sửa\]/g, "");
  c = c.replace(/\[edit\]/g, "");

  // Remove reference numbers [1], [2], etc.
  c = c.replace(/\[\d+\]/g, "");

  // Remove Wikipedia-style links but keep text
  c = c.replace(/\[([^\]]+)\]\(https?:\/\/vi\.wikipedia\.org[^)]*\)/g, "$1");
  c = c.replace(/\[([^\]]+)\]\(https?:\/\/en\.wikipedia\.org[^)]*\)/g, "$1");

  // Remove image markup
  c = c.replace(/!\[[^\]]*\]\([^)]*\)/g, "");

  // Remove navigation sections
  c = c.replace(/Bảng chọn chính[\s\S]*?(?=\n#|\n\*\*)/g, "");
  c = c.replace(/chuyển sang thanh bên ẩn/g, "");
  c = c.replace(/Tìm kiếm[\s\S]*?(?=\n#)/g, "");

  // Remove "Xem thêm", "Tham khảo", "Liên kết ngoài" sections at end
  c = c.replace(/\n## Xem thêm[\s\S]*$/g, "");
  c = c.replace(/\n## Tham khảo[\s\S]*$/g, "");
  c = c.replace(/\n## Liên kết ngoài[\s\S]*$/g, "");
  c = c.replace(/\n## Chú thích[\s\S]*$/g, "");
  c = c.replace(/\n## References[\s\S]*$/g, "");
  c = c.replace(/\n## External links[\s\S]*$/g, "");
  c = c.replace(/\n## See also[\s\S]*$/g, "");

  // Remove leftover Wikipedia footer/sidebar content
  c = c.replace(/Thể loại:[\s\S]*$/g, "");
  c = c.replace(/Categories:[\s\S]*$/g, "");

  // Remove empty links
  c = c.replace(/\[\]\([^)]*\)/g, "");

  // Remove excessive blank lines
  c = c.replace(/\n{4,}/g, "\n\n\n");

  // Remove lines that are just punctuation or very short
  c = c
    .split("\n")
    .filter((line) => {
      const trimmed = line.trim();
      if (trimmed.length === 0) return true; // keep blank lines
      if (trimmed.length < 3 && !/^#/.test(trimmed)) return false;
      if (/^[\*\-\[\]|]+$/.test(trimmed)) return false;
      return true;
    })
    .join("\n");

  // Clean up spacing
  c = c.replace(/\n{3,}/g, "\n\n");
  c = c.trim();

  return c;
}

async function main() {
  console.log("🧹 Cleaning up Wikipedia markup from chapters...\n");

  let updated = 0;
  let errors = 0;

  for (const bookId of BOOK_IDS) {
    // Fetch chapters
    const { data: chapters, error } = await supabase
      .from("chapters")
      .select("id, title, content_markdown")
      .eq("book_id", bookId)
      .order("chapter_order");

    if (error || !chapters) {
      console.error(`❌ Book ${bookId}: ${error?.message}`);
      errors++;
      continue;
    }

    const bookTitle = chapters[0]?.title || bookId;
    console.log(`📖 Processing book (${chapters.length} chapters)...`);

    for (const ch of chapters) {
      if (!ch.content_markdown) continue;

      const cleaned = cleanWikiMarkup(ch.content_markdown);

      // Only update if actually changed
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

  console.log(`\n🎉 Done! Updated ${updated} chapters, ${errors} errors.`);
}

main().catch(console.error);
