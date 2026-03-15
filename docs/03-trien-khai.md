# 03. TRIỂN KHAI HỆ THỐNG

## 1. Công nghệ sử dụng

### 1.1 Bảng tổng hợp công nghệ

| STT | Công nghệ | Phiên bản | Vai trò | Lý do chọn |
|-----|-----------|-----------|---------|------------|
| 1 | Next.js | 15.x | Framework full-stack React | App Router hiện đại, tối ưu SSR/SSG, tích hợp Server Actions |
| 2 | TypeScript | 5.x | Ngôn ngữ lập trình chính | Type safety cao, hỗ trợ IDE tốt, refactor an toàn |
| 3 | Tailwind CSS | v4 | Styling UI | Utility-first, dark mode native, responsive nhanh |
| 4 | Supabase | latest | Database + Auth + Storage | BaaS all-in-one: PostgreSQL, Auth, Storage, Realtime, RLS |
| 5 | @supabase/supabase-js | 2.x | Supabase Client SDK | Client library cho cả Browser và Server |
| 6 | @supabase/ssr | latest | SSR helpers for Next.js | Quản lý cookie session trong Server Components/Actions |
| 7 | react-pdf / @react-pdf-viewer | latest | Render PDF trên trình duyệt | Đọc PDF trực tiếp trong web app, UX tốt cho e-book |
| 8 | react-markdown + remark-gfm + rehype-highlight | latest | Render Markdown | Hỗ trợ GFM (table, task list), highlight code đẹp |
| 9 | Zod | 3.x | Runtime validation | Validate đầu vào chặt chẽ giữa client/server |
| 10 | lucide-react | latest | Icon system | Nhẹ, đồng bộ phong cách modern UI |
| 11 | clsx + tailwind-merge | latest | Gộp class Tailwind | Tránh xung đột class, viết component linh hoạt |

### 1.2 Mô tả chi tiết các công nghệ lõi

- **Next.js 15**
  - Sử dụng **App Router** theo cấu trúc thư mục `app/`.
  - Tận dụng **React Server Components** để giảm JS phía client.
  - Dùng **Server Actions** cho form submit, giảm boilerplate API.
  - Dùng **API Routes** trong `app/api` cho các tình huống client-side fetching.
  - Dùng **middleware** để chặn truy cập trái phép và kiểm soát RBAC.
  - Kết hợp **dynamic/static rendering** theo từng route để tối ưu hiệu năng.

- **TypeScript 5.x**
  - Bảo đảm type safety toàn bộ stack từ UI, server actions đến Supabase query.
  - Giảm lỗi runtime khi phát triển tính năng phức tạp (premium, RBAC, phân trang).
  - IDE support tốt cho auto-complete, rename symbol, refactoring.

- **Tailwind CSS v4**
  - Phù hợp xây dựng nhanh giao diện hiện đại.
  - Hỗ trợ dark mode và glassmorphism tự nhiên.
  - Dễ chuẩn hóa spacing, typography, responsive theo breakpoints.

- **Supabase (PostgreSQL + Auth + Storage)**
  - **Supabase PostgreSQL**: managed database với full ACID, JSONB, full-text search, index chiến lược.
  - **Supabase Auth**: xác thực email/password, OAuth (Google, GitHub...), Magic Link, session quản lý tự động.
  - **Supabase Storage**: lưu trữ ảnh bìa, file PDF với bucket policies và access control.
  - **Row Level Security (RLS)**: kiểm soát quyền truy cập dữ liệu ngay tại tầng database.
  - Áp dụng RBAC theo role: `ADMIN`, `AUTHOR`, `READER` qua bảng `profiles`.

---

## 2. Kiến trúc hệ thống

### 2.1 Mô tả kiến trúc tổng quan

Hệ thống được xây dựng theo kiến trúc web full-stack trên Next.js App Router:

1. **Presentation Layer**
   - Browser hiển thị UI.
   - Thành phần giao diện chia thành Server Components (render dữ liệu) và Client Components (tương tác).

2. **Application Layer (Next.js Server)**
   - Route Groups: `(admin)`, `(auth)`, `(main)`.
   - Server Actions xử lý các thao tác ghi dữ liệu (CRUD).
   - API Routes phục vụ client-side fetch/search/filter.
   - Middleware đảm nhiệm xác thực và phân quyền truy cập tuyến đường.

3. **Data Access Layer**
   - Supabase Client (server/browser) với `@supabase/ssr` cho cookie-based session.

4. **Data Layer**
   - Supabase PostgreSQL lưu trữ người dùng (profiles), sách, chương, mua premium, đăng ký tác giả.
   - Row Level Security (RLS) policies kiểm soát quyền truy cập tại tầng database.

5. **Storage Layer**
   - **Supabase Storage** quản lý ảnh bìa và file PDF với bucket policies.

### 2.2 Sơ đồ kiến trúc (Mermaid)

```mermaid
flowchart LR
    A[Browser Client] --> B[Next.js 15 App Router]
    B --> C[Server Components]
    B --> D[Server Actions / API Routes]
    B --> E[Middleware Auth + RBAC]

    D --> F[Supabase Client]
    F --> G[(Supabase PostgreSQL)]
    F --> H[Supabase Auth]
    F --> I[Supabase Storage]

    A --> F
```

### 2.3 Luồng xử lý tiêu biểu

- Người dùng truy cập trang đọc chương.
- Middleware kiểm tra session Supabase Auth, xác định có cần đăng nhập hay không.
- Server Component lấy dữ liệu chapter/book từ Supabase (qua `supabase.from('chapters')`).
- Hàm kiểm tra premium xác định quyền đọc.
- Nếu được phép: render PDF/Markdown.
- Nếu không được phép: hiển thị màn hình yêu cầu mua premium.

---

## 3. Cấu trúc thư mục

### 3.1 Cây thư mục dự án

```text
book-library/
├── supabase/
│   ├── config.toml             # Supabase local config
│   ├── migrations/             # SQL migration files
│   │   └── 001_initial_schema.sql
│   └── seed.sql                # Seed data
├── public/
│   └── images/                 # Static images (placeholders)
├── src/
│   ├── app/
│   │   ├── (admin)/admin/     # Admin panel
│   │   │   ├── layout.tsx     # Admin layout with sidebar
│   │   │   ├── page.tsx       # Dashboard
│   │   │   ├── books/         # Book management
│   │   │   │   ├── page.tsx   # Books list
│   │   │   │   ├── new/page.tsx
│   │   │   │   └── [bookId]/
│   │   │   │       ├── edit/page.tsx
│   │   │   │       └── chapters/
│   │   │   │           ├── page.tsx
│   │   │   │           ├── new/page.tsx
│   │   │   │           └── [chapterId]/edit/page.tsx
│   │   │   ├── categories/    # Category management
│   │   │   └── users/         # User management
│   │   ├── (auth)/auth/       # Authentication
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── callback/route.ts  # Supabase Auth callback
│   │   ├── (main)/            # Public pages
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx       # Homepage
│   │   │   ├── books/
│   │   │   │   ├── page.tsx   # Browse books
│   │   │   │   └── [slug]/page.tsx  # Book detail
│   │   │   ├── read/
│   │   │   │   └── [bookSlug]/
│   │   │   │       └── [chapterSlug]/page.tsx  # Reader
│   │   │   ├── authors/[authorId]/page.tsx
│   │   │   ├── library/page.tsx    # My library
│   │   │   └── me/                 # User profile area
│   │   ├── api/               # API routes
│   │   ├── layout.tsx         # Root layout
│   │   └── globals.css        # Global styles + dark theme
│   ├── components/
│   │   ├── ui/                # Reusable UI atoms
│   │   ├── layout/            # Navbar, Sidebar, Footer
│   │   ├── books/             # Book-related components
│   │   ├── reader/            # Reader components
│   │   ├── admin/             # Admin components
│   │   └── premium/           # Premium/payment components
│   ├── lib/                   # Utilities
│   │   ├── supabase/
│   │   │   ├── client.ts      # Supabase Browser client
│   │   │   ├── server.ts      # Supabase Server client (cookies)
│   │   │   └── admin.ts       # Supabase Admin client (service role)
│   │   ├── premium-access.ts  # Premium gating logic
│   │   └── utils.ts           # Helper functions
│   ├── server/actions/        # Server Actions
│   ├── types/                 # TypeScript types
│   │   └── database.types.ts  # Supabase generated types
│   └── middleware.ts          # Auth middleware (Supabase session refresh)
```

### 3.2 Quy ước đặt tên

- **Route Groups**: dùng dấu ngoặc tròn `()` để tổ chức route mà không ảnh hưởng URL.
  - Ví dụ: `(admin)/admin/books` vẫn có URL là `/admin/books`.
- **Dynamic routes**: dùng ngoặc vuông `[]` cho tham số động.
  - Ví dụ: `books/[slug]/page.tsx`.
- **Tên file trong App Router**:
  - `page.tsx`: entry của route.
  - `layout.tsx`: layout dùng chung.
  - `loading.tsx`, `error.tsx`: trạng thái tải/lỗi.
- **Tách domain theo thư mục**:
  - `components/books`, `components/admin`, `server/actions` để dễ mở rộng bảo trì.

---

## 4. Code tiêu biểu

### 4.1 Supabase Client Setup

```typescript
// src/lib/supabase/server.ts
// Server-side Supabase client (Server Components, Actions, API Routes)

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database.types";

export async function createSupabaseServer() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component read-only — bỏ qua lỗi set cookie
          }
        },
      },
    }
  );
}
```

```typescript
// src/lib/supabase/client.ts
// Browser-side Supabase client (Client Components)

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database.types";

export function createSupabaseBrowser() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

```typescript
// src/lib/supabase/admin.ts
// Admin client (service role) cho Server Actions cần bypass RLS

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

export const supabaseAdmin = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);
```

### 4.2 Server Action - CRUD Sách

```typescript
// src/server/actions/books.actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase/server";

// Schema validate dữ liệu đầu vào từ form admin
const bookSchema = z.object({
  title: z.string().min(2, "Tiêu đề phải từ 2 ký tự"),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, "Slug không hợp lệ"),
  description: z.string().min(10, "Mô tả quá ngắn"),
  author_id: z.string().uuid(),
  format_type: z.enum(["PDF", "MARKDOWN", "MIXED"]),
  premium_mode: z.enum(["FREE", "BOOK_PREMIUM", "CHAPTER_PREMIUM"]).default("FREE"),
  is_premium: z.boolean().default(false),
  book_price_cents: z.number().nonnegative().optional(),
  cover_image_url: z.string().url().optional(),
});

type BookInput = z.infer<typeof bookSchema>;

async function ensureAdmin() {
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Chưa đăng nhập");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "ADMIN") {
    throw new Error("Bạn không có quyền thực hiện thao tác này");
  }
  return supabase;
}

export async function createBook(input: BookInput) {
  const supabase = await ensureAdmin();
  const data = bookSchema.parse(input);

  const { data: created, error } = await supabase
    .from("books")
    .insert({
      ...data,
      book_price_cents: data.is_premium ? data.book_price_cents ?? 0 : null,
    })
    .select("id, slug, title")
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/admin/books");
  revalidatePath("/books");
  return created;
}

export async function updateBook(bookId: string, input: Partial<BookInput>) {
  const supabase = await ensureAdmin();
  const parsed = bookSchema.partial().parse(input);

  const { data: updated, error } = await supabase
    .from("books")
    .update({
      ...parsed,
      book_price_cents: parsed.is_premium === false ? null : parsed.book_price_cents,
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookId)
    .select("id, slug, updated_at")
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/admin/books");
  revalidatePath(`/books/${updated.slug}`);
  return updated;
}

export async function deleteBook(bookId: string) {
  const supabase = await ensureAdmin();

  const { error } = await supabase
    .from("books")
    .delete()
    .eq("id", bookId);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/books");
  revalidatePath("/books");
  return { success: true };
}
```

### 4.3 Component BookCard - Dark Glassmorphism

```tsx
// src/components/books/BookCard.tsx
import Link from "next/link";
import Image from "next/image";
import { Star, Crown } from "lucide-react";
import { clsx } from "clsx";

type BookCardProps = {
  slug: string;
  title: string;
  authorName: string;
  coverImage?: string | null;
  ratingAvg: number;
  isPremium: boolean;
};

export default function BookCard({
  slug,
  title,
  authorName,
  coverImage,
  ratingAvg,
  isPremium,
}: BookCardProps) {
  const roundedRating = Math.max(0, Math.min(5, Math.round(ratingAvg)));

  return (
    <Link
      href={`/books/${slug}`}
      className={clsx(
        "group relative overflow-hidden rounded-2xl",
        "bg-gray-900/50 backdrop-blur-xl border border-white/10",
        "transition-all duration-300 hover:-translate-y-1 hover:border-violet-400/50",
        "hover:shadow-[0_0_30px_rgba(139,92,246,0.25)]"
      )}
    >
      {/* Gradient accent phía trên card */}
      <div className="h-1 w-full bg-gradient-to-r from-fuchsia-500 via-violet-500 to-cyan-400" />

      <div className="p-4">
        <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-white/10">
          <Image
            src={coverImage ?? "/images/book-placeholder.jpg"}
            alt={`Bìa sách ${title}`}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 768px) 45vw, (max-width: 1280px) 25vw, 18vw"
          />
        </div>

        <div className="mt-4 space-y-2">
          <h3 className="line-clamp-2 text-sm font-semibold text-white">{title}</h3>
          <p className="text-xs text-gray-300">Tác giả: {authorName}</p>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-amber-400">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className={clsx("h-4 w-4", i < roundedRating ? "fill-current" : "opacity-30")} />
              ))}
            </div>

            {isPremium && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-1 text-[10px] font-medium text-amber-300">
                <Crown className="h-3 w-3" /> Premium
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
```

### 4.4 API Route - Tìm kiếm sách

```typescript
// src/app/api/search/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const supabase = await createSupabaseServer();

  const q = searchParams.get("q")?.trim() ?? "";
  const category = searchParams.get("category")?.trim() ?? "";
  const premium = searchParams.get("premium")?.trim();

  const page = Number(searchParams.get("page") ?? "1");
  const limit = Number(searchParams.get("limit") ?? "12");

  const safePage = Number.isFinite(page) && page > 0 ? page : 1;
  const safeLimit = Number.isFinite(limit) && limit > 0 && limit <= 50 ? limit : 12;

  const from = (safePage - 1) * safeLimit;
  const to = from + safeLimit - 1;

  // Xây dựng query
  let query = supabase
    .from("books")
    .select(`
      id, title, slug, cover_image_url, is_premium,
      author_profiles!inner(pen_name)
    `, { count: "exact" })
    .eq("is_published", true)
    .order("published_at", { ascending: false })
    .range(from, to);

  // Tìm kiếm theo từ khóa
  if (q) {
    query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
  }

  // Lọc theo premium
  if (premium === "true") query = query.eq("is_premium", true);
  if (premium === "false") query = query.eq("is_premium", false);

  const { data: items, count, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    data: items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: count ?? 0,
      totalPages: Math.ceil((count ?? 0) / safeLimit),
    },
  });
}
```

### 4.5 Middleware - Supabase Auth Session Refresh

```typescript
// src/middleware.ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  let supabaseResponse = NextResponse.next({ request: req });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            req.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request: req });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session — QUAN TRỌNG: phải gọi trước mọi kiểm tra auth
  const { data: { user } } = await supabase.auth.getUser();

  const { pathname } = req.nextUrl;
  const isAdminRoute = pathname.startsWith("/admin");

  if (!isAdminRoute) return supabaseResponse;

  // Chưa đăng nhập => chuyển về trang login
  if (!user) {
    const loginUrl = new URL("/auth/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Kiểm tra role ADMIN
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    // Chạy middleware cho tất cả route trừ assets
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

### 4.6 Premium Access Check

```typescript
// src/lib/premium-access.ts
import { createSupabaseServer } from "@/lib/supabase/server";

/**
 * Kiểm tra người dùng có quyền đọc chapter hay không.
 * Luật:
 * 1) Chapter free preview => cho đọc.
 * 2) Có purchase COMPLETED cho chapter hoặc cả book => cho đọc.
 * 3) Còn lại => chặn.
 */
export async function checkChapterAccess(userId: string | null, chapterId: string) {
  const supabase = await createSupabaseServer();

  // Lấy thông tin chapter + book để biết premium/free
  const { data: chapter } = await supabase
    .from("chapters")
    .select(`
      id, is_free_preview, book_id,
      books!inner(is_premium)
    `)
    .eq("id", chapterId)
    .single();

  if (!chapter) {
    return { allowed: false, reason: "CHAPTER_NOT_FOUND" as const };
  }

  // Chương xem thử luôn được đọc
  if (chapter.is_free_preview) {
    return { allowed: true, reason: "FREE_PREVIEW" as const };
  }

  // Sách không premium thì đọc tự do
  if (!chapter.books.is_premium) {
    return { allowed: true, reason: "BOOK_FREE" as const };
  }

  // Chưa đăng nhập => không thể xác minh quyền mua
  if (!userId) {
    return { allowed: false, reason: "UNAUTHENTICATED" as const };
  }

  // Tìm purchase đã hoàn tất theo chapter hoặc theo book
  const { data: purchase } = await supabase
    .from("purchases")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "COMPLETED")
    .or(`chapter_id.eq.${chapter.id},book_id.eq.${chapter.book_id}`)
    .limit(1)
    .maybeSingle();

  if (purchase) {
    return { allowed: true, reason: "PURCHASED" as const };
  }

  return { allowed: false, reason: "PAYMENT_REQUIRED" as const };
}
```

### 4.7 Reader Page

```tsx
// src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx
import { notFound } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { checkChapterAccess } from "@/lib/premium-access";
import MarkdownRenderer from "@/components/reader/MarkdownRenderer";
import PdfReader from "@/components/reader/PdfReader";
import PremiumPaywall from "@/components/premium/PremiumPaywall";

type PageProps = {
  params: Promise<{ bookSlug: string; chapterSlug: string }>;
};

export default async function ReaderPage({ params }: PageProps) {
  const { bookSlug, chapterSlug } = await params;
  const supabase = await createSupabaseServer();

  // Lấy user hiện tại (nếu có)
  const { data: { user } } = await supabase.auth.getUser();

  // Tải chapter theo slug sách + slug chương
  const { data: chapter } = await supabase
    .from("chapters")
    .select(`
      id, title, content_markdown, pdf_file_url, is_free_preview,
      books!inner(id, title, slug, is_premium, is_published)
    `)
    .eq("slug", chapterSlug)
    .eq("books.slug", bookSlug)
    .eq("books.is_published", true)
    .single();

  if (!chapter) return notFound();

  // Kiểm tra quyền đọc premium
  const access = await checkChapterAccess(user?.id ?? null, chapter.id);

  if (!access.allowed) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <PremiumPaywall
          bookId={chapter.books.id}
          chapterId={chapter.id}
          title={chapter.title}
          reason={access.reason}
        />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 text-gray-100">
      <header className="mb-6 rounded-2xl border border-white/10 bg-gray-900/40 p-4 backdrop-blur">
        <p className="text-xs uppercase tracking-wide text-violet-300">Đang đọc</p>
        <h1 className="text-xl font-semibold">{chapter.books.title}</h1>
        <h2 className="text-sm text-gray-300">Chương: {chapter.title}</h2>
      </header>

      {/* Ưu tiên PDF, nếu không có thì fallback sang Markdown */}
      {chapter.pdf_file_url ? (
        <PdfReader fileUrl={chapter.pdf_file_url} />
      ) : (
        <article className="prose prose-invert max-w-none rounded-2xl border border-white/10 bg-gray-900/40 p-6 backdrop-blur">
          <MarkdownRenderer content={chapter.content_markdown ?? ""} />
        </article>
      )}
    </main>
  );
}
```

### 4.8 Auth Callback Route

```typescript
// src/app/(auth)/auth/callback/route.ts
import { createSupabaseServer } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Lỗi xác thực => redirect về login
  return NextResponse.redirect(`${origin}/auth/login?error=auth_callback_failed`);
}
```

---

### Tổng kết phần triển khai

Tài liệu triển khai đã mô tả đầy đủ stack công nghệ (Next.js + Supabase), kiến trúc App Router, cấu trúc thư mục chuẩn hóa và các đoạn code tiêu biểu cho các luồng quan trọng: Supabase client setup, CRUD sách, tìm kiếm, RBAC qua middleware, premium gating, trang đọc online đa định dạng, và auth callback. Đây là nền tảng vững chắc để mở rộng các tính năng nâng cao như thanh toán thật, hệ thống gợi ý, và tối ưu hiệu năng ở giai đoạn sau.


