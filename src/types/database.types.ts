/* eslint-disable @typescript-eslint/no-empty-object-type */

/**
 * Supabase Database Types (hand-written, match 001_initial_schema.sql)
 *
 * Sau khi chạy migration, có thể generate chính xác hơn bằng:
 *   npx supabase gen types typescript --project-id <ID> > src/types/database.types.ts
 */

export type UserRole = "ADMIN" | "AUTHOR" | "READER";
export type FormatType = "PDF" | "MARKDOWN" | "MIXED";
export type PremiumMode = "FREE" | "BOOK_PREMIUM" | "CHAPTER_PREMIUM";
export type PurchaseStatus = "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED";
export type PurchaseTargetType = "BOOK" | "CHAPTER";

/* ────────────────────────────── Row types ────────────────────────────── */

export interface Profile {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthorProfile {
  id: string;
  user_id: string;
  pen_name: string;
  bio: string | null;
  avatar_url: string | null;
  social_links: Record<string, string> | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Book {
  id: string;
  author_id: string;
  title: string;
  slug: string;
  description: string | null;
  cover_image_url: string | null;
  format_type: FormatType;
  premium_mode: PremiumMode;
  is_published: boolean;
  is_premium: boolean;
  book_price_cents: number | null;
  pdf_file_url: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Chapter {
  id: string;
  book_id: string;
  title: string;
  slug: string;
  chapter_order: number;
  content_markdown: string | null;
  pdf_file_url: string | null;
  is_published: boolean;
  is_free_preview: boolean;
  is_premium: boolean;
  chapter_price_cents: number | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookCategory {
  book_id: string;
  category_id: string;
  created_at: string;
}

export interface Subscription {
  id: string;
  subscriber_id: string;
  author_id: string;
  created_at: string;
}

export interface Purchase {
  id: string;
  user_id: string;
  target_type: PurchaseTargetType;
  book_id: string | null;
  chapter_id: string | null;
  amount_cents: number;
  status: PurchaseStatus;
  currency: string;
  created_at: string;
  updated_at: string;
}

export interface ReadingProgress {
  id: string;
  user_id: string;
  book_id: string;
  chapter_id: string | null;
  percent: number;
  position: Record<string, unknown> | null;
  last_read_at: string;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  user_id: string;
  book_id: string;
  rating: number;
  title: string | null;
  content: string;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

/* ────────────────────────── Database schema ────────────────────────── */

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string };
        Update: Partial<Profile>;
      };
      author_profiles: {
        Row: AuthorProfile;
        Insert: Omit<AuthorProfile, "id" | "created_at" | "updated_at"> & { id?: string };
        Update: Partial<AuthorProfile>;
      };
      books: {
        Row: Book;
        Insert: Omit<Book, "id" | "created_at" | "updated_at"> & { id?: string };
        Update: Partial<Book>;
      };
      chapters: {
        Row: Chapter;
        Insert: Omit<Chapter, "id" | "created_at" | "updated_at"> & { id?: string };
        Update: Partial<Chapter>;
      };
      categories: {
        Row: Category;
        Insert: Omit<Category, "id" | "created_at" | "updated_at"> & { id?: string };
        Update: Partial<Category>;
      };
      book_categories: {
        Row: BookCategory;
        Insert: Omit<BookCategory, "created_at">;
        Update: Partial<BookCategory>;
      };
      subscriptions: {
        Row: Subscription;
        Insert: Omit<Subscription, "id" | "created_at"> & { id?: string };
        Update: Partial<Subscription>;
      };
      purchases: {
        Row: Purchase;
        Insert: Omit<Purchase, "id" | "created_at" | "updated_at"> & { id?: string };
        Update: Partial<Purchase>;
      };
      reading_progress: {
        Row: ReadingProgress;
        Insert: Omit<ReadingProgress, "id" | "created_at" | "updated_at"> & { id?: string };
        Update: Partial<ReadingProgress>;
      };
      reviews: {
        Row: Review;
        Insert: Omit<Review, "id" | "created_at" | "updated_at"> & { id?: string };
        Update: Partial<Review>;
      };
    };
    Views: {};
    Functions: {};
    Enums: {
      user_role: UserRole;
      format_type: FormatType;
      premium_mode: PremiumMode;
      purchase_status: PurchaseStatus;
      purchase_target_type: PurchaseTargetType;
    };
  };
}
