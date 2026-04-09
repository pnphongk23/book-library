/**
 * Seed 10 sách từ dữ liệu đã crawl Wikipedia VN
 * Chạy: npx tsx scripts/seed-from-crawled.ts
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { join } from "path";

const SUPABASE_URL = "https://njbblqqxwyinoenynodd.supabase.co";
const SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5qYmJscXF4d3lpbm9lbnlub2RkIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzU1NjQ2NCwiZXhwIjoyMDg5MTMyNDY0fQ.l4gM0794h3wVa9vlXck7OgQTcOzlBnWHS7R7QrhL6ws";

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Existing IDs
const EXISTING_AUTHOR = "0193ee9e-4bfc-4c10-82f4-6f6e74093d6a"; // Master Coder
const EXISTING_CATEGORIES = {
  lap_trinh: "2cc60236-cb2c-409a-bef6-7e4ea28cde18",
  kinh_doanh: "15e09420-ac2b-4a83-a718-65afcfa17522",
  phat_trien_ban_than: "7338be81-78d9-4d92-b64c-92f4c11a533d",
};

// ──────────── Helpers ────────────

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()
    .replace(/^-|-$/g, "");
}

/** Split crawled content into chapters of ~800-1500 words each */
function splitIntoChapters(
  content: string,
  bookTitle: string,
  chapterTitles: string[]
): Array<{ title: string; slug: string; content_markdown: string }> {
  // Clean up content: remove excessive wiki markup
  let cleaned = content
    .replace(/\[sửa \| sửa mã nguồn\]/g, "")
    .replace(/\[edit\]/g, "")
    .replace(/\[\d+\]/g, "")
    .replace(/\n{3,}/g, "\n\n");

  // Split by ## headings or paragraphs
  const sections = cleaned.split(/(?=^##\s)/m).filter((s) => s.trim().length > 100);

  const chapters: Array<{ title: string; slug: string; content_markdown: string }> = [];

  if (sections.length >= chapterTitles.length) {
    // Enough sections — map 1:1
    for (let i = 0; i < chapterTitles.length; i++) {
      const sectionContent = sections[i] || "";
      chapters.push({
        title: chapterTitles[i],
        slug: slugify(chapterTitles[i]),
        content_markdown: `# ${chapterTitles[i]}\n\n${sectionContent.trim()}`,
      });
    }
  } else {
    // Not enough sections — divide content evenly
    const words = cleaned.split(/\s+/);
    const wordsPerChapter = Math.ceil(words.length / chapterTitles.length);

    for (let i = 0; i < chapterTitles.length; i++) {
      const start = i * wordsPerChapter;
      const end = Math.min(start + wordsPerChapter, words.length);
      const chunkContent = words.slice(start, end).join(" ");
      if (chunkContent.trim().length < 50) continue;

      chapters.push({
        title: chapterTitles[i],
        slug: slugify(chapterTitles[i]),
        content_markdown: `# ${chapterTitles[i]}\n\n${chunkContent.trim()}`,
      });
    }
  }

  return chapters;
}

// ──────────── Book Definitions ────────────

interface BookDef {
  title: string;
  title_en: string;
  author_name: string;
  description: string;
  categories: string[]; // category slugs
  premium_mode: "FREE" | "BOOK_PREMIUM" | "CHAPTER_PREMIUM";
  is_premium: boolean;
  book_price_cents?: number;
  chapter_titles: string[];
  source_file: "a" | "b";
  source_index: number;
}

const BOOKS: BookDef[] = [
  {
    title: "1984",
    title_en: "Nineteen Eighty-Four",
    author_name: "George Orwell",
    description:
      "Tiểu thuyết phản địa đàng kinh điển của George Orwell về một xã hội toàn trị, nơi chính phủ kiểm soát mọi khía cạnh của cuộc sống con người. Một tác phẩm cảnh báo đầy ám ảnh về quyền lực và tự do.",
    categories: ["van-hoc-kinh-dien", "chinh-tri-xa-hoi"],
    premium_mode: "FREE",
    is_premium: false,
    chapter_titles: [
      "Giới thiệu về George Orwell và bối cảnh sáng tác",
      "Thế giới của Đảng và Big Brother",
      "Nhân vật Winston Smith",
      "Tình yêu và sự nổi loạn",
      "Ngôn ngữ mới (Newspeak)",
      "Bộ máy giám sát và kiểm soát",
      "Phòng 101 - Nỗi sợ tận cùng",
      "Chủ đề quyền lực và tự do",
      "Ảnh hưởng và di sản văn học",
      "1984 trong thế giới hiện đại",
    ],
    source_file: "a",
    source_index: 0,
  },
  {
    title: "Giết Con Chim Nhại",
    title_en: "To Kill a Mockingbird",
    author_name: "Harper Lee",
    description:
      "Câu chuyện về công lý, phân biệt chủng tộc và sự trưởng thành qua góc nhìn của cô bé Scout ở miền Nam nước Mỹ. Một kiệt tác văn học Mỹ được yêu mến nhất mọi thời đại.",
    categories: ["van-hoc-kinh-dien"],
    premium_mode: "CHAPTER_PREMIUM",
    is_premium: true,
    chapter_titles: [
      "Bối cảnh và tác giả Harper Lee",
      "Thị trấn Maycomb và gia đình Finch",
      "Nhân vật Scout và Jem",
      "Atticus Finch - Biểu tượng công lý",
      "Vụ án Tom Robinson",
      "Boo Radley - Bí ẩn và sự thật",
      "Phân biệt chủng tộc trong tiểu thuyết",
      "Sự trưởng thành và mất đi sự ngây thơ",
      "Ý nghĩa biểu tượng con chim nhại",
      "Di sản và ảnh hưởng văn hóa",
    ],
    source_file: "a",
    source_index: 1,
  },
  {
    title: "Trăm Năm Cô Đơn",
    title_en: "One Hundred Years of Solitude",
    author_name: "Gabriel García Márquez",
    description:
      "Thiên sử thi kỳ ảo về bảy thế hệ gia đình Buendía ở thị trấn Macondo. Tác phẩm đỉnh cao của chủ nghĩa hiện thực huyền ảo Mỹ Latinh, đoạt giải Nobel Văn học.",
    categories: ["van-hoc-kinh-dien"],
    premium_mode: "FREE",
    is_premium: false,
    chapter_titles: [
      "Gabriel García Márquez và Chủ nghĩa hiện thực huyền ảo",
      "Thị trấn Macondo và nguồn gốc",
      "Thế hệ đầu tiên - José Arcadio Buendía",
      "Chiến tranh và chính trị",
      "Tình yêu và bi kịch gia đình",
      "Những phép màu và điều kỳ ảo",
      "Sự suy tàn của Macondo",
      "Vòng lặp lịch sử và định mệnh",
      "Chủ đề cô đơn và ký ức",
      "Ảnh hưởng đến văn học thế giới",
      "Phân tích nghệ thuật kể chuyện",
    ],
    source_file: "a",
    source_index: 2,
  },
  {
    title: "Đại Gia Gatsby",
    title_en: "The Great Gatsby",
    author_name: "F. Scott Fitzgerald",
    description:
      "Câu chuyện về giấc mơ Mỹ, tình yêu và sự ảo tưởng trong thập niên 1920 hào nhoáng. Một trong những tiểu thuyết vĩ đại nhất của văn học Mỹ thế kỷ 20.",
    categories: ["van-hoc-kinh-dien"],
    premium_mode: "BOOK_PREMIUM",
    is_premium: true,
    book_price_cents: 99000,
    chapter_titles: [
      "F. Scott Fitzgerald và Thời đại Jazz",
      "Người kể chuyện Nick Carraway",
      "Jay Gatsby - Giấc mơ và ảo tưởng",
      "Daisy Buchanan và ánh đèn xanh",
      "Thế giới thượng lưu Long Island",
      "Tình yêu và sự phản bội",
      "Giấc mơ Mỹ và sự sụp đổ",
      "Biểu tượng trong tiểu thuyết",
      "Bi kịch của Gatsby",
      "Di sản văn học và chuyển thể điện ảnh",
    ],
    source_file: "a",
    source_index: 3,
  },
  {
    title: "Kẻ Trộm Sách",
    title_en: "The Book Thief",
    author_name: "Markus Zusak",
    description:
      "Câu chuyện cảm động về cô bé Liesel Meminger trong Thế chiến II, người tìm thấy sức mạnh và hy vọng qua những cuốn sách. Được kể bởi Thần Chết, một góc nhìn độc đáo về chiến tranh.",
    categories: ["van-hoc-kinh-dien", "tieu-thuyet-hien-dai"],
    premium_mode: "FREE",
    is_premium: false,
    chapter_titles: [
      "Markus Zusak và nguồn cảm hứng",
      "Người kể chuyện - Thần Chết",
      "Liesel Meminger và gia đình Hubermann",
      "Sức mạnh của ngôn từ",
      "Max Vandenburg và tình bạn",
      "Nước Đức trong Thế chiến II",
      "Những cuốn sách bị đánh cắp",
      "Phố Thiên Đàng (Himmel Street)",
      "Mất mát và hy vọng",
      "Ý nghĩa và thông điệp",
    ],
    source_file: "a",
    source_index: 4,
  },
  {
    title: "Xứ Cát",
    title_en: "Dune",
    author_name: "Frank Herbert",
    description:
      "Thiên sử thi khoa học viễn tưởng vĩ đại nhất mọi thời đại. Câu chuyện về hành tinh sa mạc Arrakis, gia tộc Atreides và cuộc đấu tranh sinh tồn giữa các thế lực vũ trụ.",
    categories: ["khoa-hoc-vien-tuong"],
    premium_mode: "CHAPTER_PREMIUM",
    is_premium: true,
    chapter_titles: [
      "Frank Herbert và thế giới Dune",
      "Hành tinh Arrakis - Xứ Cát",
      "Gia tộc Atreides",
      "Gia tộc Harkonnen và âm mưu",
      "Paul Atreides - Người được chọn",
      "Người Fremen và văn hóa sa mạc",
      "Gia vị Melange và quyền lực",
      "Chủ đề sinh thái và tôn giáo",
      "Cuộc chiến giành quyền lực",
      "Di sản và ảnh hưởng văn hóa",
    ],
    source_file: "b",
    source_index: 0,
  },
  {
    title: "Anh Chàng Hobbit",
    title_en: "The Hobbit",
    author_name: "J.R.R. Tolkien",
    description:
      "Cuộc phiêu lưu kỳ thú của Bilbo Baggins cùng đoàn người lùn đi tìm kho báu rồng Smaug. Tác phẩm mở đầu cho thế giới Trung Địa huyền thoại của Tolkien.",
    categories: ["khoa-hoc-vien-tuong"],
    premium_mode: "FREE",
    is_premium: false,
    chapter_titles: [
      "J.R.R. Tolkien và thế giới Trung Địa",
      "Bilbo Baggins - Anh chàng Hobbit",
      "Gandalf và đoàn người lùn",
      "Hành trình đến Núi Cô Đơn",
      "Gollum và Chiếc nhẫn",
      "Rừng Tối (Mirkwood)",
      "Rồng Smaug và kho báu",
      "Trận chiến Năm Cánh Quân",
      "Chủ đề dũng cảm và trưởng thành",
      "Từ Hobbit đến Chúa Nhẫn",
    ],
    source_file: "b",
    source_index: 1,
  },
  {
    title: "Đấu Trường Sinh Tử",
    title_en: "The Hunger Games",
    author_name: "Suzanne Collins",
    description:
      "Trong một tương lai phản địa đàng, cô gái Katniss Everdeen phải chiến đấu sống còn trong trò chơi truyền hình của Capitol. Bộ ba tiểu thuyết gây chấn động toàn cầu.",
    categories: ["khoa-hoc-vien-tuong", "tieu-thuyet-hien-dai"],
    premium_mode: "BOOK_PREMIUM",
    is_premium: true,
    book_price_cents: 129000,
    chapter_titles: [
      "Suzanne Collins và nguồn cảm hứng",
      "Thế giới Panem và Capitol",
      "Katniss Everdeen - Cô gái lửa",
      "Luật chơi Hunger Games",
      "Đấu trường và sinh tồn",
      "Peeta Mellark và tình yêu",
      "Cuộc cách mạng chống Capitol",
      "Chủ đề bạo lực và truyền thông",
      "Mockingjay - Biểu tượng nổi dậy",
      "Ảnh hưởng văn hóa và điện ảnh",
    ],
    source_file: "b",
    source_index: 2,
  },
  {
    title: "Harry Potter",
    title_en: "Harry Potter Series",
    author_name: "J.K. Rowling",
    description:
      "Bộ truyện phép thuật vĩ đại nhất thế kỷ 21 về cậu bé phù thủy Harry Potter và cuộc chiến chống lại Chúa tể Hắc ám Voldemort. Hiện tượng văn hóa toàn cầu với hơn 500 triệu bản.",
    categories: ["khoa-hoc-vien-tuong"],
    premium_mode: "CHAPTER_PREMIUM",
    is_premium: true,
    chapter_titles: [
      "J.K. Rowling - Từ nghèo khó đến huyền thoại",
      "Thế giới phép thuật Hogwarts",
      "Harry Potter và Hòn Đá Phù Thủy",
      "Nhân vật Harry, Ron và Hermione",
      "Voldemort và thế lực Hắc ám",
      "Trường Hogwarts và bốn nhà",
      "Quidditch và thể thao phép thuật",
      "Bí mật của Dumbledore",
      "Trận chiến cuối cùng",
      "Hiện tượng văn hóa Harry Potter",
      "Di sản và thế giới mở rộng",
    ],
    source_file: "b",
    source_index: 3,
  },
  {
    title: "Kiêu Hãnh Và Định Kiến",
    title_en: "Pride and Prejudice",
    author_name: "Jane Austen",
    description:
      "Kiệt tác văn học Anh về tình yêu, kiêu hãnh và những định kiến xã hội thông qua câu chuyện của Elizabeth Bennet và Mr. Darcy. Tiểu thuyết lãng mạn được yêu thích nhất mọi thời đại.",
    categories: ["van-hoc-kinh-dien"],
    premium_mode: "BOOK_PREMIUM",
    is_premium: true,
    book_price_cents: 89000,
    chapter_titles: [
      "Jane Austen và thời đại Regency",
      "Gia đình Bennet",
      "Elizabeth Bennet - Nữ chính thông minh",
      "Mr. Darcy - Kiêu hãnh và hiểu lầm",
      "Tình yêu và hôn nhân thế kỷ 19",
      "Wickham và sự lừa dối",
      "Pemberley và sự thay đổi",
      "Chủ đề giai cấp và xã hội",
      "Phong cách văn chương Jane Austen",
      "Chuyển thể và ảnh hưởng văn hóa",
    ],
    source_file: "b",
    source_index: 4,
  },
];

// ──────────── Main ────────────

async function main() {
  console.log("🚀 Bắt đầu seed 10 sách từ dữ liệu crawled...\n");

  // Load crawled data
  const booksA = JSON.parse(
    readFileSync(join(__dirname, "crawled-books-a.json"), "utf-8")
  );
  const booksB = JSON.parse(
    readFileSync(join(__dirname, "crawled-books-b.json"), "utf-8")
  );
  const crawledData = { a: booksA, b: booksB };

  // Step 1: Create new categories
  console.log("📂 Tạo categories mới...");
  const newCategories = [
    { name: "Văn học kinh điển", slug: "van-hoc-kinh-dien", description: "Tác phẩm văn học kinh điển thế giới" },
    { name: "Tiểu thuyết hiện đại", slug: "tieu-thuyet-hien-dai", description: "Tiểu thuyết xuất sắc thời hiện đại" },
    { name: "Khoa học viễn tưởng", slug: "khoa-hoc-vien-tuong", description: "Sci-Fi, Fantasy và viễn tưởng" },
    { name: "Chính trị xã hội", slug: "chinh-tri-xa-hoi", description: "Sách về chính trị, xã hội và triết học" },
  ];

  const categoryIds: Record<string, string> = { ...EXISTING_CATEGORIES };

  for (const cat of newCategories) {
    const { data, error } = await supabase
      .from("categories")
      .upsert(cat, { onConflict: "slug" })
      .select("id")
      .single();
    if (error) {
      console.error(`  ❌ Category "${cat.name}": ${error.message}`);
      // Try to fetch existing
      const { data: existing } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", cat.slug)
        .single();
      if (existing) categoryIds[cat.slug] = existing.id;
    } else {
      categoryIds[cat.slug] = data.id;
      console.log(`  ✅ ${cat.name} → ${data.id}`);
    }
  }

  // Step 2: Create 3 new author users
  console.log("\n👤 Tạo tác giả mới...");

  const authorUsers = [
    {
      email: "author.classics@booklibrary.dev",
      name: "Thư Viện Kinh Điển",
      pen_name: "Thư Viện Kinh Điển",
      bio: "Tuyển tập và giới thiệu những tác phẩm văn học kinh điển thế giới đến bạn đọc Việt Nam.",
    },
    {
      email: "author.scifi@booklibrary.dev",
      name: "Thế Giới Viễn Tưởng",
      pen_name: "Thế Giới Viễn Tưởng",
      bio: "Chuyên trang giới thiệu và phân tích các tác phẩm khoa học viễn tưởng, fantasy nổi tiếng thế giới.",
    },
    {
      email: "author.modern@booklibrary.dev",
      name: "Văn Học Đương Đại",
      pen_name: "Văn Học Đương Đại",
      bio: "Giới thiệu các tác phẩm văn học hiện đại xuất sắc được yêu thích toàn cầu.",
    },
  ];

  const authorProfileIds: Record<string, string> = {
    "Master Coder": EXISTING_AUTHOR,
  };

  for (const au of authorUsers) {
    try {
      // Create user
      const { data: userData, error: userError } =
        await supabase.auth.admin.createUser({
          email: au.email,
          password: "BookLibrary2024!",
          email_confirm: true,
          user_metadata: { name: au.name },
        });

      if (userError) {
        console.error(`  ❌ User "${au.name}": ${userError.message}`);
        // Try to find existing
        const { data: users } = await supabase.auth.admin.listUsers();
        const existing = users?.users?.find((u) => u.email === au.email);
        if (existing) {
          const { data: ap } = await supabase
            .from("author_profiles")
            .select("id")
            .eq("user_id", existing.id)
            .single();
          if (ap) authorProfileIds[au.pen_name] = ap.id;
        }
        continue;
      }

      const userId = userData.user.id;

      // Update profile role to AUTHOR
      await supabase
        .from("profiles")
        .update({ role: "AUTHOR" })
        .eq("id", userId);

      // Create author profile
      const { data: apData, error: apError } = await supabase
        .from("author_profiles")
        .insert({
          user_id: userId,
          pen_name: au.pen_name,
          bio: au.bio,
          is_verified: true,
        })
        .select("id")
        .single();

      if (apError) {
        console.error(`  ❌ Author profile "${au.pen_name}": ${apError.message}`);
      } else {
        authorProfileIds[au.pen_name] = apData.id;
        console.log(`  ✅ ${au.pen_name} → ${apData.id}`);
      }
    } catch (err: any) {
      console.error(`  ❌ ${au.name}: ${err.message}`);
    }
  }

  // Map author names to pen names
  const authorMapping: Record<string, string> = {
    "George Orwell": "Thư Viện Kinh Điển",
    "Harper Lee": "Thư Viện Kinh Điển",
    "Gabriel García Márquez": "Thư Viện Kinh Điển",
    "F. Scott Fitzgerald": "Thư Viện Kinh Điển",
    "Jane Austen": "Thư Viện Kinh Điển",
    "Markus Zusak": "Văn Học Đương Đại",
    "Frank Herbert": "Thế Giới Viễn Tưởng",
    "J.R.R. Tolkien": "Thế Giới Viễn Tưởng",
    "Suzanne Collins": "Thế Giới Viễn Tưởng",
    "J.K. Rowling": "Thế Giới Viễn Tưởng",
  };

  // Step 3: Create books and chapters
  console.log("\n📚 Tạo sách và chương...\n");

  let totalBooks = 0;
  let totalChapters = 0;

  for (const bookDef of BOOKS) {
    const crawledBook =
      crawledData[bookDef.source_file][bookDef.source_index];
    const crawledContent = crawledBook?.content || "";

    const penName = authorMapping[bookDef.author_name] || "Master Coder";
    const authorId = authorProfileIds[penName];

    if (!authorId) {
      console.error(`  ❌ Không tìm thấy author cho "${bookDef.title}" (${penName})`);
      continue;
    }

    const bookSlug = slugify(bookDef.title);

    // Insert book
    const { data: bookData, error: bookError } = await supabase
      .from("books")
      .insert({
        author_id: authorId,
        title: bookDef.title,
        slug: bookSlug,
        description: bookDef.description,
        format_type: "MARKDOWN",
        premium_mode: bookDef.premium_mode,
        is_published: true,
        is_premium: bookDef.is_premium,
        book_price_cents: bookDef.book_price_cents || null,
        published_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (bookError) {
      console.error(`  ❌ Book "${bookDef.title}": ${bookError.message}`);
      continue;
    }

    const bookId = bookData.id;
    console.log(`  📖 ${bookDef.title} → ${bookId}`);
    totalBooks++;

    // Create chapters from crawled content
    const chapters = splitIntoChapters(
      crawledContent,
      bookDef.title,
      bookDef.chapter_titles
    );

    for (let i = 0; i < chapters.length; i++) {
      const ch = chapters[i];
      const isFirstChapters =
        bookDef.premium_mode === "CHAPTER_PREMIUM" ? i < 2 : false;

      const { error: chError } = await supabase.from("chapters").insert({
        book_id: bookId,
        title: ch.title,
        slug: ch.slug,
        chapter_order: i + 1,
        content_markdown: ch.content_markdown,
        is_published: true,
        is_free_preview: isFirstChapters || bookDef.premium_mode === "FREE",
        is_premium:
          bookDef.premium_mode === "BOOK_PREMIUM" ||
          (bookDef.premium_mode === "CHAPTER_PREMIUM" && !isFirstChapters),
      });

      if (chError) {
        console.error(`    ❌ Chapter "${ch.title}": ${chError.message}`);
      } else {
        totalChapters++;
      }
    }
    console.log(`    ✅ ${chapters.length} chương`);

    // Create book-category mappings
    for (const catSlug of bookDef.categories) {
      const catId = categoryIds[catSlug];
      if (catId) {
        await supabase
          .from("book_categories")
          .insert({ book_id: bookId, category_id: catId })
          .then(({ error }) => {
            if (error)
              console.error(`    ❌ Category map "${catSlug}": ${error.message}`);
          });
      }
    }
  }

  console.log("\n" + "=".repeat(50));
  console.log(`🎉 Hoàn thành!`);
  console.log(`   📚 Sách mới: ${totalBooks}`);
  console.log(`   📄 Chương mới: ${totalChapters}`);
  console.log(`   📂 Categories: ${Object.keys(categoryIds).length}`);
  console.log(`   👤 Tác giả: ${Object.keys(authorProfileIds).length}`);
  console.log("=".repeat(50));
}

main().catch(console.error);
