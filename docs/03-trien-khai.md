# 03. TRIỂN KHAI HỆ THỐNG

## 1. Công nghệ sử dụng

### 1.1 Bảng tổng hợp công nghệ

| STT | Công nghệ | Phiên bản | Vai trò | Lý do chọn |
|-----|-----------|-----------|---------|------------|
| 1 | Next.js | 15.x | Framework full-stack React | Hỗ trợ Server Components, Server Actions, tối ưu SSR |
| 2 | TypeScript | 5.x | Ngôn ngữ lập trình chính | Kiểm tra kiểu dữ liệu tĩnh, giảm lỗi runtime |
| 3 | Tailwind CSS | v4 | Styling giao diện | Viết CSS nhanh theo utility class, hỗ trợ responsive |
| 4 | PostgreSQL | (managed) | Hệ quản trị CSDL quan hệ | Hỗ trợ ACID, JSONB, full-text search, Row Level Security |
| 5 | Supabase SDK | 2.x | Thư viện kết nối CSDL và dịch vụ | Truy vấn PostgreSQL, xác thực, lưu trữ file từ cả server và client |
| 6 | @supabase/ssr | latest | Hỗ trợ SSR cho Next.js | Quản lý cookie session trong Server Components/Actions |
| 7 | react-pdf / @react-pdf-viewer | latest | Hiển thị file PDF trên trình duyệt | Cho phép đọc PDF trực tiếp trên web |
| 8 | react-markdown + remark-gfm + rehype-highlight | latest | Hiển thị nội dung Markdown | Hỗ trợ bảng, danh sách, highlight code |
| 9 | Zod | 3.x | Kiểm tra dữ liệu đầu vào | Validate dữ liệu từ form trước khi xử lý |
| 10 | lucide-react | latest | Hệ thống icon | Bộ icon SVG nhẹ, thống nhất phong cách giao diện |
| 11 | clsx + tailwind-merge | latest | Gộp class CSS | Tránh xung đột class khi kết hợp nhiều điều kiện |

### 1.2 Mô tả chi tiết các công nghệ lõi

- **Next.js 15**
  - Sử dụng **App Router** theo cấu trúc thư mục `app/`.
  - Sử dụng **React Server Components** để render HTML phía server, giảm JavaScript gửi về trình duyệt.
  - Sử dụng **Server Actions** để xử lý thao tác ghi dữ liệu (thêm, sửa, xóa) từ form.
  - Sử dụng **API Routes** trong `app/api` cho các trường hợp cần gọi API từ phía client.
  - Sử dụng **middleware** để kiểm tra xác thực và phân quyền trước khi truy cập trang.

- **TypeScript 5.x**
  - Kiểm tra kiểu dữ liệu tĩnh xuyên suốt từ giao diện, server actions đến truy vấn CSDL.
  - Giảm lỗi runtime khi phát triển tính năng phức tạp (premium, phân quyền, phân trang).
  - Hỗ trợ IDE tốt cho auto-complete và refactoring an toàn.

- **Tailwind CSS v4**
  - Viết CSS nhanh theo lớp tiện ích (utility class).
  - Hỗ trợ dark mode và responsive theo breakpoints.
  - Dễ chuẩn hóa spacing, typography trong toàn bộ giao diện.

- **PostgreSQL (hệ quản trị CSDL)**
  - Cơ sở dữ liệu quan hệ hỗ trợ đầy đủ ACID, JSONB, full-text search.
  - Áp dụng **Row Level Security (RLS)** để kiểm soát quyền truy cập dữ liệu trực tiếp tại tầng CSDL.
  - Phân quyền theo vai trò (RBAC): `ADMIN`, `AUTHOR`, `READER` thông qua bảng `profiles`.

- **Hệ thống xác thực (Authentication)**
  - Xác thực bằng email và mật khẩu, quản lý session JWT tự động.
  - Hỗ trợ mở rộng xác thực qua OAuth (Google, GitHub).

- **Dịch vụ lưu trữ file (Storage)**
  - Lưu trữ ảnh bìa sách và file PDF nội dung.
  - Áp dụng chính sách truy cập (bucket policies) để kiểm soát quyền đọc/ghi file.

---

## 2. Kiến trúc hệ thống

### 2.1 Mô tả kiến trúc tổng quan

Hệ thống được xây dựng theo mô hình **MVC (Model-View-Controller)**, trong đó các thành phần được phân tách rõ ràng:

1. **Model (Mô hình dữ liệu)**
   - Các định nghĩa kiểu dữ liệu TypeScript trong `src/types/` ánh xạ cấu trúc bảng PostgreSQL.
   - Schema cơ sở dữ liệu được quản lý qua file migration SQL (`supabase/migrations/`).
   - Thư viện Zod kiểm tra tính hợp lệ của dữ liệu đầu vào từ form.

2. **View (Giao diện người dùng)**
   - Các trang và component React trong `src/app/` và `src/components/`.
   - Server Components render HTML phía server, giúp tải trang nhanh và hỗ trợ SEO.
   - Client Components (khai báo `"use client"`) xử lý tương tác: nhập liệu, sự kiện click, dialog.
   - Giao diện được xây dựng bằng Tailwind CSS và thư viện shadcn/ui.

3. **Controller (Điều khiển xử lý)**
   - Server Actions trong `src/server/actions/` xử lý logic nghiệp vụ: thêm, sửa, xóa dữ liệu cho từng module (sách, tác giả, danh mục, đánh giá, người dùng).
   - API Routes trong `src/app/api/` phục vụ tìm kiếm và lọc dữ liệu từ phía client.
   - Middleware (`src/middleware.ts`) kiểm tra xác thực và phân quyền trước khi truy cập các trang được bảo vệ.

Ngoài ra, tầng dữ liệu sử dụng hệ quản trị CSDL PostgreSQL với cơ chế Row Level Security (RLS) để phân quyền truy cập trực tiếp tại tầng CSDL. Hệ thống xác thực quản lý phiên đăng nhập qua JWT, và dịch vụ lưu trữ file quản lý ảnh bìa sách cùng file PDF nội dung.

### 2.2 Sơ đồ kiến trúc (Mermaid)

```mermaid
flowchart TB
    subgraph View ["View - Giao diện"]
        A1[Server Components<br/>Render HTML phía server]
        A2[Client Components<br/>Xử lý tương tác]
    end

    subgraph Controller ["Controller - Xử lý"]
        B1[Server Actions<br/>CRUD nghiệp vụ]
        B2[API Routes<br/>Tìm kiếm, lọc]
        B3[Middleware<br/>Xác thực, phân quyền]
    end

    subgraph Model ["Model - Dữ liệu"]
        C1[(PostgreSQL<br/>+ RLS)]
        C2[Authentication<br/>JWT Session]
        C3[Storage<br/>PDF, Ảnh bìa]
    end

    A1 --> B1
    A2 --> B1
    A2 --> B2
    B3 --> B1
    B1 --> C1
    B2 --> C1
    B1 --> C2
    B1 --> C3
```

### 2.3 Luồng xử lý tiêu biểu

- Người dùng truy cập trang đọc chương.
- Middleware kiểm tra session xác thực, xác định người dùng có cần đăng nhập hay không.
- Server Component truy vấn dữ liệu chapter/book từ PostgreSQL.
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

Phần triển khai đã mô tả đầy đủ các công nghệ sử dụng, kiến trúc MVC, cấu trúc thư mục và các đoạn code tiêu biểu cho các luồng xử lý chính: kết nối CSDL, CRUD sách, tìm kiếm, phân quyền qua middleware, kiểm tra quyền truy cập premium, trang đọc sách trực tuyến đa định dạng, và xử lý callback xác thực.


