import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

// 1. Đọc Env
function loadEnv(filePath: string): Record<string, string> {
  const env: Record<string, string> = {};
  const content = readFileSync(filePath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    env[trimmed.slice(0, eqIdx)] = trimmed.slice(eqIdx + 1);
  }
  return env;
}

const env = loadEnv(resolve(__dirname, "../.env.local"));
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// 2. Data mẫu
const CATEGORIES = [
  { name: "Lập trình", slug: "lap-trinh", description: "Sách về kỹ thuật phần mềm, code, kiến trúc hệ thống" },
  { name: "Kinh doanh", slug: "kinh-doanh", description: "Khởi nghiệp, quản lý, đầu tư và tài chính" },
  { name: "Phát triển bản thân", slug: "phat-trien-ban-than", description: "Kỹ năng mềm, tâm lý học, tư duy" },
];

const BOOKS = [
  {
    title: "Clean Code - Mã Sạch",
    slug: "clean-code-ma-sach",
    description: "Cuốn sách kinh điển của Robert C. Martin về cách viết mã nguồn sạch, dễ đọc và dễ bảo trì.",
    cover_image_url: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=600&auto=format&fit=crop",
    categories: ["lap-trinh"],
    format_type: "MIXED",
    premium_mode: "CHAPTER_PREMIUM",
    is_published: true,
    is_premium: false,
    chapters: [
      { title: "Chương 1: Mã sạch", slug: "chuong-1-ma-sach", chapter_order: 1, content_markdown: "# Chương 1: Mã sạch\n\nViết code sạch giống như vẽ một bức tranh nghệ thuật...", is_published: true, is_free_preview: true },
      { title: "Chương 2: Đặt tên có ý nghĩa", slug: "chuong-2-dat-ten", chapter_order: 2, content_markdown: "# Chương 2: Đặt tên\n\nTên biến nên nói lên ý định của người viết...", is_published: true, is_free_preview: true },
      { title: "Chương 3: Hàm", slug: "chuong-3-ham", chapter_order: 3, content_markdown: "# Chương 3: Hàm\n\nHàm nên nhỏ và chỉ làm một việc duy nhất...", is_published: true, is_free_preview: false, is_premium: true, chapter_price_cents: 10000 },
    ]
  },
  {
    title: "Tâm lý học về Tiền",
    slug: "tam-ly-hoc-ve-tien",
    description: "Những bài học vượt thời gian về sự giàu có, lòng tham và hạnh phúc.",
    cover_image_url: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=600&auto=format&fit=crop",
    categories: ["kinh-doanh", "phat-trien-ban-than"],
    format_type: "MARKDOWN",
    premium_mode: "BOOK_PREMIUM",
    is_published: true,
    is_premium: true,
    book_price_cents: 150000,
    chapters: [
      { title: "Lời tựa", slug: "loi-tua", chapter_order: 1, content_markdown: "# Lời tựa\n\nTiền bạc có mặt ở khắp mọi nơi...", is_published: true, is_free_preview: true },
      { title: "Không ai bị điên", slug: "khong-ai-bi-dien", chapter_order: 2, content_markdown: "## Không ai bị điên\n\nMọi người làm những việc điên rồ với tiền bạc...", is_published: true, is_free_preview: false, is_premium: true },
    ]
  },
  {
    title: "Làm Chủ Thói Quen Nhỏ",
    slug: "lam-chu-thoi-quen-nho",
    description: "Atomic Habits - Cách thay đổi nhỏ tạo ra sự khác biệt lớn.",
    cover_image_url: "https://images.unsplash.com/photo-1455390582262-044cdead27d8?q=80&w=600&auto=format&fit=crop",
    categories: ["phat-trien-ban-than"],
    format_type: "PDF",
    premium_mode: "FREE",
    is_published: true,
    is_premium: false,
    pdf_file_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
    chapters: [
      { title: "Sức mạnh của những thói quen tý hon", slug: "suc-manh-thoi-quen", chapter_order: 1, content_markdown: "Giới thiệu về sức mạnh của lãi kép trong thói quen...", is_published: true, is_free_preview: true },
    ]
  }
];

async function main() {
  console.log("🚀 Bắt đầu tạo dữ liệu mẫu Sách...\n");

  // --- A. TẠO AUTHOR ACCOUNT ---
  const AUTHOR_EMAIL = "author_seed@booklibrary.com";
  let authorUserId;
  let authorProfileId;

  console.log("👨‍💻 1. Đang kiểm tra/tạo Author...");
  const { data: users } = await supabase.auth.admin.listUsers();
  const existingAuthor = users?.users?.find(u => u.email === AUTHOR_EMAIL);

  if (existingAuthor) {
    authorUserId = existingAuthor.id;
    console.log("   ✅ Author đã tồn tại:", authorUserId);
  } else {
    const { data: authData, error } = await supabase.auth.admin.createUser({
      email: AUTHOR_EMAIL,
      password: "Author@123",
      email_confirm: true,
      user_metadata: { name: "Tác Giả Mẫu" }
    });
    if (error) throw error;
    authorUserId = authData.user.id;
    console.log("   ✅ Đã tạo mới Author Auth:", authorUserId);
    await new Promise(r => setTimeout(r, 2000)); // Đợi DB trigger tạo public.profiles
  }

  // Update role = AUTHOR cho profile
  await supabase.from("profiles").update({ role: "AUTHOR", name: "Tác Giả Mẫu" }).eq("id", authorUserId);

  // Xem đã có author_profiles chưa
  const { data: exProfile } = await supabase.from("author_profiles").select("id").eq("user_id", authorUserId).single();
  if (exProfile) {
    authorProfileId = exProfile.id;
    console.log("   ✅ Đã có hồ sơ tác giả:", authorProfileId);
  } else {
    const { data: newAu, error: auErr } = await supabase.from("author_profiles").insert({
      user_id: authorUserId,
      pen_name: "Master Coder",
      bio: "Một tác giả đam mê chia sẻ kiến thức.",
      is_verified: true,
    }).select("id").single();
    if (auErr) throw auErr;
    authorProfileId = newAu.id;
    console.log("   ✅ Đã tạo hồ sơ tác giả:", authorProfileId);
  }

  // --- B. TẠO CATEGORIES ---
  console.log("\n📚 2. Đang tạo Categories...");
  const catMap = new Map();
  for (const cat of CATEGORIES) {
    const { data, error } = await supabase
      .from("categories")
      .upsert({ ...cat }, { onConflict: "slug" })
      .select("id, slug")
      .single();
    if (error) throw error;
    catMap.set(data.slug, data.id);
    console.log(`   + Created: ${cat.name}`);
  }

  // --- C. TẠO SÁCH ---
  console.log("\n📖 3. Đang tạo Sách và Chương...");
  for (const b of BOOKS) {
    const { chapters, categories, ...bookData } = b;
    
    // Tạo Sách
    const { data: insertedBook, error: bookErr } = await supabase
      .from("books")
      .upsert({
        ...bookData,
        author_id: authorProfileId,
        published_at: new Date().toISOString()
      }, { onConflict: "slug" })
      .select("id")
      .single();

    if (bookErr) throw bookErr;
    console.log(`\n   📓 Sách: ${b.title}`);

    // Book Categories
    for (const catSlug of categories) {
      const catId = catMap.get(catSlug);
      if (catId) {
        await supabase.from("book_categories").upsert({
          book_id: insertedBook.id,
          category_id: catId
        });
      }
    }

    // Chapters
    for (const ch of chapters) {
      const { error: chErr } = await supabase
        .from("chapters")
        .upsert({
          ...ch,
          book_id: insertedBook.id,
        }, { onConflict: "book_id,slug" });
      
      if (chErr) throw chErr;
      console.log(`      📝 Chương: ${ch.title}`);
    }
  }

  console.log("\n✅ XONG! Dữ liệu mẫu đã được seed thành công.");
  console.log("🌐 Mở http://localhost:3000/books để xem kết quả!");
}

main().catch(console.error);
