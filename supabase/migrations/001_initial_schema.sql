-- Book Library - Supabase Initial Schema
-- Tạo enums, tables, triggers, indexes, RLS policies

-- 1. Enums
CREATE TYPE user_role AS ENUM ('ADMIN', 'AUTHOR', 'READER');
CREATE TYPE format_type AS ENUM ('PDF', 'MARKDOWN', 'MIXED');
CREATE TYPE premium_mode AS ENUM ('FREE', 'BOOK_PREMIUM', 'CHAPTER_PREMIUM');
CREATE TYPE purchase_status AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED');
CREATE TYPE purchase_target_type AS ENUM ('BOOK', 'CHAPTER');

-- 2. Profiles (extends auth.users)
CREATE TABLE profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name       VARCHAR(150) NOT NULL DEFAULT '',
  email      VARCHAR(255) NOT NULL DEFAULT '',
  avatar_url TEXT,
  role       user_role NOT NULL DEFAULT 'READER',
  is_active  BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_profiles_role ON profiles(role);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.email, '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 3. Author Profiles
CREATE TABLE author_profiles (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  pen_name     VARCHAR(150) NOT NULL,
  bio          TEXT,
  avatar_url   TEXT,
  social_links JSONB,
  is_verified  BOOLEAN NOT NULL DEFAULT false,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_author_profiles_pen_name ON author_profiles(pen_name);

-- 4. Books
CREATE TABLE books (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id        UUID NOT NULL REFERENCES author_profiles(id) ON DELETE RESTRICT,
  title            VARCHAR(255) NOT NULL,
  slug             VARCHAR(255) UNIQUE NOT NULL,
  description      TEXT,
  cover_image_url  TEXT,
  format_type      format_type NOT NULL DEFAULT 'MARKDOWN',
  premium_mode     premium_mode NOT NULL DEFAULT 'FREE',
  is_published     BOOLEAN NOT NULL DEFAULT false,
  is_premium       BOOLEAN NOT NULL DEFAULT false,
  book_price_cents INTEGER,
  pdf_file_url     TEXT,
  published_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_books_author ON books(author_id);
CREATE INDEX idx_books_published ON books(is_published);
CREATE INDEX idx_books_slug ON books(slug);
CREATE INDEX idx_books_published_at ON books(published_at);

-- 5. Chapters
CREATE TABLE chapters (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id             UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  title               VARCHAR(255) NOT NULL,
  slug                VARCHAR(255) NOT NULL,
  chapter_order       INTEGER NOT NULL,
  content_markdown    TEXT,
  pdf_file_url        TEXT,
  is_published        BOOLEAN NOT NULL DEFAULT false,
  is_free_preview     BOOLEAN NOT NULL DEFAULT false,
  is_premium          BOOLEAN NOT NULL DEFAULT false,
  chapter_price_cents INTEGER,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (book_id, slug),
  UNIQUE (book_id, chapter_order)
);
CREATE INDEX idx_chapters_book ON chapters(book_id, is_published);

-- 6. Categories
CREATE TABLE categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(120) UNIQUE NOT NULL,
  slug        VARCHAR(140) UNIQUE NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Book ↔ Category (junction)
CREATE TABLE book_categories (
  book_id     UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (book_id, category_id)
);
CREATE INDEX idx_book_categories_cat ON book_categories(category_id);

-- 8. Subscriptions
CREATE TABLE subscriptions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscriber_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  author_id     UUID NOT NULL REFERENCES author_profiles(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (subscriber_id, author_id)
);

-- 9. Purchases
CREATE TABLE purchases (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  target_type  purchase_target_type NOT NULL,
  book_id      UUID REFERENCES books(id) ON DELETE SET NULL,
  chapter_id   UUID REFERENCES chapters(id) ON DELETE SET NULL,
  amount_cents INTEGER NOT NULL,
  status       purchase_status NOT NULL DEFAULT 'PENDING',
  currency     VARCHAR(10) NOT NULL DEFAULT 'VND',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_purchases_user_status ON purchases(user_id, status);
CREATE INDEX idx_purchases_book ON purchases(book_id);

-- 10. Reading Progress
CREATE TABLE reading_progress (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  book_id      UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  chapter_id   UUID REFERENCES chapters(id) ON DELETE SET NULL,
  percent      DOUBLE PRECISION NOT NULL DEFAULT 0,
  position     JSONB,
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, book_id, chapter_id)
);
CREATE INDEX idx_reading_progress_user ON reading_progress(user_id, last_read_at);

-- 11. Reviews
CREATE TABLE reviews (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  book_id    UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  rating     SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title      VARCHAR(255),
  content    TEXT NOT NULL,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, book_id)
);
CREATE INDEX idx_reviews_book ON reviews(book_id, is_visible);

-- 12. RLS Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE books ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read own, admins can read all
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Books: published books visible to all
CREATE POLICY "Published books are viewable" ON books FOR SELECT USING (is_published = true);
CREATE POLICY "Authors can manage own books" ON books FOR ALL USING (
  author_id IN (SELECT id FROM author_profiles WHERE user_id = auth.uid())
);

-- Chapters: published chapters in published books visible
CREATE POLICY "Published chapters are viewable" ON chapters FOR SELECT USING (
  is_published = true AND book_id IN (SELECT id FROM books WHERE is_published = true)
);

-- Categories: public read
CREATE POLICY "Categories are public" ON categories FOR SELECT USING (true);

-- Purchases: users see own
CREATE POLICY "Users can view own purchases" ON purchases FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create purchases" ON purchases FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Reading progress: users manage own
CREATE POLICY "Users manage own progress" ON reading_progress FOR ALL USING (auth.uid() = user_id);

-- Subscriptions: users manage own subscriptions
CREATE POLICY "Users can view own subscriptions" ON subscriptions FOR SELECT USING (auth.uid() = subscriber_id);
CREATE POLICY "Users can create own subscriptions" ON subscriptions FOR INSERT WITH CHECK (auth.uid() = subscriber_id);
CREATE POLICY "Users can delete own subscriptions" ON subscriptions FOR DELETE USING (auth.uid() = subscriber_id);

-- Reviews: public read, users manage own
CREATE POLICY "Reviews are public" ON reviews FOR SELECT USING (is_visible = true);
CREATE POLICY "Users manage own reviews" ON reviews FOR ALL USING (auth.uid() = user_id);
