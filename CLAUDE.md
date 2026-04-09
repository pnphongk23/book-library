# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**BookLibrary** — A modern e-book library management system (Vietnamese academic project). Full-stack web app for managing, reading, and purchasing e-books with role-based access (Admin, Author, Reader, Guest). Supports PDF and Markdown content formats with a premium/free chapter monetization model.

## Commands

```bash
npm run dev          # Start dev server (Next.js 16 + Turbopack)
npm run build        # Production build
npm run lint         # ESLint (flat config, next/core-web-vitals + typescript)
npm run start        # Start production server
```

No test runner is configured yet.

## Tech Stack

- **Next.js 16.1** (App Router, Server Components, Server Actions)
- **React 19**, **TypeScript 5**, strict mode
- **Tailwind CSS v4** (PostCSS plugin, NOT the classic `tailwind.config.js` — theme defined in `globals.css` via `@theme inline`)
- **Supabase** — Auth (email/password, JWT sessions), PostgreSQL (managed), Storage (file uploads)
- **Zod v4** for validation in Server Actions
- **react-markdown** + rehype-highlight + remark-gfm for Markdown rendering
- **lucide-react** for icons
- **clsx** + **tailwind-merge** via `cn()` utility

## Architecture

### Route Groups (App Router)

```
src/app/
├── (main)/          # Public-facing pages (Navbar + Footer layout)
│   ├── page.tsx                          # Homepage
│   ├── books/[slug]/                     # Book detail
│   ├── read/[bookSlug]/[chapterSlug]/    # Reader page (PDF/Markdown)
│   ├── authors/[authorId]/               # Author public profile
│   ├── author/                           # Author self-management (register, edit, dashboard, my-books)
│   ├── library/                          # User's purchased books + reading history
│   ├── checkout/                         # Premium purchase flow
│   └── profile/                          # User profile management
├── (admin)/admin/   # Admin panel (sidebar layout, ADMIN role required)
│   ├── page.tsx                          # Dashboard with stats
│   ├── books/                            # CRUD books + chapters
│   ├── categories/                       # CRUD categories
│   └── users/                            # User management
├── (auth)/auth/     # Auth pages (centered card layout)
│   ├── login/
│   ├── register/
│   └── callback/route.ts                # Supabase OAuth callback
└── api/
    ├── search/route.ts                   # Book search with filters
    └── upload/route.ts                   # File upload (images, PDFs, ADMIN only)
```

### Three Supabase Client Patterns

All in `src/lib/supabase/`:
- **`server.ts`** → `createSupabaseServer()` — Server Components & Server Actions (uses `cookies()`)
- **`client.ts`** → `createSupabaseBrowser()` — Client Components (browser client)
- **`admin.ts`** → `supabaseAdmin` — Service role client (bypasses RLS, use only in trusted server contexts)

### Server Actions (`src/server/actions/`)

All business logic lives in Server Actions (not API routes). Each file follows the pattern:
- `"use server"` directive
- Zod validation for inputs
- Returns `ActionResult<T>` type: `{ success: true, data: T }` or `{ success: false, error: string }`
- Auth check via `supabase.auth.getUser()` + profile role verification

Key action files:
| File | Responsibility |
|------|---------------|
| `auth.actions.ts` | Register, login, logout |
| `books.actions.ts` | Book CRUD, listing, detail fetch (largest file) |
| `chapters.actions.ts` | Chapter CRUD, ordering |
| `categories.actions.ts` | Category CRUD |
| `users.actions.ts` | Admin user management, role assignment |
| `authors.actions.ts` | Author profile registration, editing, public profile |
| `purchases.actions.ts` | Premium purchase creation, user library |
| `reviews.actions.ts` | Book reviews/ratings |
| `subscriptions.actions.ts` | Author follow/unfollow |
| `reading-progress.actions.ts` | Reading position tracking |

### Premium Access Control

`src/lib/premium-access.ts` — `checkChapterAccess(userId, chapterId)` implements the access rules:
1. Free preview chapters → always accessible
2. Non-premium books/chapters → always accessible
3. User has COMPLETED purchase for chapter or its parent book → accessible
4. Otherwise → blocked (paywall)

Premium modes on books: `FREE`, `BOOK_PREMIUM`, `CHAPTER_PREMIUM`

### Middleware

`src/middleware.ts` — Only matches `/admin/*` routes. Checks Supabase auth session and verifies `ADMIN` role, redirects unauthorized users.

### Types

- **`src/types/database.types.ts`** — Hand-written Supabase DB types (Row, Insert, Update for each table). Can be regenerated: `npx supabase gen types typescript --project-id <ID>`
- **`src/types/index.ts`** — Composite types for Server Action inputs/outputs (BookWithAuthor, BookDetail, ChapterContent, ActionResult, etc.)

## Database

**Supabase PostgreSQL** with migrations in `supabase/migrations/`:
- `001_initial_schema.sql` — All tables, enums, indexes, RLS policies, auto-profile trigger
- `002_subscriptions_rls_patch.sql` — RLS fix for subscriptions

Key tables: `profiles`, `author_profiles`, `books`, `chapters`, `categories`, `book_categories`, `subscriptions`, `purchases`, `reading_progress`, `reviews`

Custom enums: `user_role`, `format_type`, `premium_mode`, `purchase_status`, `purchase_target_type`

`profiles` is auto-created via DB trigger when a user signs up through Supabase Auth (`auth.users` → `profiles`).

## Design System

- **Dark theme only** — `<html lang="vi" className="dark">`, background `#030712`
- **Glassmorphism** — `.glass` and `.glass-light` CSS classes in `globals.css`
- **Color palette** defined via CSS custom properties in `@theme inline` block:
  - Primary: `#8b5cf6` (violet), Accent: `#06b6d4` (cyan)
  - Gradient: violet → cyan (`gradient-primary`, `gradient-text`)
- **Font**: Inter (Latin + Vietnamese subsets)
- Reusable UI components in `src/components/ui/` (Button, Card, Input, Badge, Pagination, etc.)
- All components use `cn()` from `src/lib/utils.ts` for className merging

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL      # Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY # Supabase anon/public key
SUPABASE_SERVICE_ROLE_KEY     # Service role key (server-only, bypasses RLS)
```

## Path Alias

`@/*` maps to `./src/*` (configured in `tsconfig.json`).

## Key Conventions

- **Language**: UI text and error messages are in Vietnamese
- **Pricing**: Stored in cents (`book_price_cents`, `chapter_price_cents`), formatted via `formatPrice()` in `src/lib/utils.ts`
- **Slugs**: Generated via `slugify()` in `src/lib/utils.ts` (NFD normalization for Vietnamese)
- **File uploads**: Currently saved to `public/uploads/` (local filesystem), not Supabase Storage — production should migrate to Storage buckets
- **No `tailwind.config.js`**: Tailwind v4 config is entirely in `src/app/globals.css` via `@theme inline`
