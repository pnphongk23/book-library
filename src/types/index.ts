export type Role = "ADMIN" | "AUTHOR" | "READER";

export interface BookWithAuthor {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  is_published: boolean;
  is_premium: boolean;
  author_profiles: {
    id: string;
    pen_name: string;
    user_id: string;
    profiles?: {
      id: string;
      name: string;
      email: string;
      avatar_url: string | null;
    };
  };
}

export interface BookWithChapters extends BookWithAuthor {
  chapters: Array<{
    id: string;
    title: string;
    slug: string;
    chapter_order: number;
    is_published: boolean;
    is_premium: boolean;
  }>;
  book_categories: Array<{
    categories: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
}

export interface ChapterWithBook {
  id: string;
  title: string;
  slug: string;
  chapter_order: number;
  content_markdown: string | null;
  pdf_file_url: string | null;
  books: BookWithAuthor;
}

export interface BookFilters {
  q?: string;
  category?: string;
  format?: "PDF" | "MARKDOWN" | "MIXED";
  premium?: "true" | "false";
  page?: number;
  limit?: number;
  authorId?: string;
  isPublished?: boolean;
}

export interface SearchParams {
  q?: string;
  category?: string;
  format?: string;
  premium?: string;
  page?: string;
  limit?: string;
}

export interface PaginationResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type ActionResult<T = null> =
  | { success: true; data: T; message?: string }
  | { success: false; error: string };

export interface UserListItem {
  id: string;
  name: string;
  email: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/* ──────────── Composite Types (Server Action Outputs) ──────────── */

/** Homepage featured book card */
export interface FeaturedBook {
  id: string;
  title: string;
  slug: string;
  cover_image_url: string | null;
  author_profiles: { pen_name: string }[] | null;
}

/** Books listing page item */
export interface BookListItem extends FeaturedBook {
  description: string | null;
  is_premium: boolean;
  book_price_cents: number | null;
  book_categories: Array<{ categories: { name: string; slug: string }[] }>;
  avg_rating: number | null;
  review_count: number;
}

/** Book detail page — full data */
export interface BookDetail {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  cover_image_url: string | null;
  format_type: string;
  premium_mode: string;
  is_published: boolean;
  is_premium: boolean;
  book_price_cents: number | null;
  published_at: string | null;
  created_at: string;
  author_profiles: {
    id: string;
    pen_name: string;
    bio: string | null;
    avatar_url: string | null;
    user_id: string;
  } | null;
  book_categories: Array<{ categories: { name: string; slug: string }[] }>;
  chapters: ChapterListItem[];
  reviews: ReviewItem[];
}

/** Chapter list item (no content) */
export interface ChapterListItem {
  id: string;
  title: string;
  slug: string;
  chapter_order: number;
  is_published: boolean;
  is_premium: boolean;
  is_free_preview: boolean;
}

/** Chapter with content for reading */
export interface ChapterContent extends ChapterListItem {
  content_markdown: string | null;
  pdf_file_url: string | null;
  books: {
    id: string;
    title: string;
    slug: string;
    author_id: string;
    is_premium: boolean;
    premium_mode: string;
  };
}

/** Review item for display */
export interface ReviewItem {
  id: string;
  rating: number;
  title: string | null;
  content: string;
  created_at: string;
  profiles: { name: string; avatar_url: string | null } | null;
}

/** Author public profile */
export interface AuthorPublicProfile {
  id: string;
  pen_name: string;
  bio: string | null;
  avatar_url: string | null;
  social_links: Record<string, string> | null;
  user_id: string;
  is_verified: boolean;
}

/** Author dashboard statistics */
export interface AuthorDashboardStats {
  total_books: number;
  total_reviews: number;
  total_subscribers: number;
  avg_rating: number | null;
  recent_reviews: ReviewItem[];
}

/** User purchase with book info */
export interface UserPurchase {
  id: string;
  target_type: "BOOK" | "CHAPTER";
  book_id: string | null;
  chapter_id: string | null;
  amount_cents: number;
  status: string;
  currency: string;
  created_at: string;
  books: {
    title: string;
    slug: string;
    cover_image_url?: string | null;
    author_profiles?: { pen_name?: string | null } | Array<{ pen_name?: string | null }> | null;
  } | null;
}

/** User reading progress with book/chapter info */
export interface UserReadingProgress {
  id: string;
  percent: number;
  last_read_at: string;
  books: { title: string; slug: string } | null;
  chapters: { title: string; slug: string } | null;
}

/** Admin dashboard aggregated stats */
export interface AdminDashboardStats {
  total_books: number;
  total_users: number;
  total_categories: number;
  total_purchases: number;
  latest_books: FeaturedBook[];
  latest_users: Array<{
    id: string;
    name: string;
    email: string;
    created_at: string;
  }>;
}
