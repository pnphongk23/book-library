-- Migration: Feature 1 — Premium Mode Simplification & Storage Buckets
-- Simplifies premium_mode enum (FREE, BOOK_PREMIUM, CHAPTER_PREMIUM) → (FREE, PREMIUM)
-- Adds Admin bypass RLS policies for books, chapters, categories, profiles
-- Adds Author RLS policies for author_profiles and chapters
-- Documents required Supabase Storage bucket configuration
-- NOTE: All policy blocks use DROP POLICY IF EXISTS for idempotency.
--       The enum migration is guarded by a DO block to be safe on re-runs.

-- ============================================================
-- SECTION 1: Alter premium_mode enum (FREE, BOOK_PREMIUM, CHAPTER_PREMIUM → FREE, PREMIUM)
-- Guarded by a DO block: only runs if BOOK_PREMIUM still exists in the enum.
-- ============================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumtypid = 'premium_mode'::regtype
      AND enumlabel = 'BOOK_PREMIUM'
  ) THEN
    -- Step 1a: Rename old enum type to allow re-creation
    ALTER TYPE premium_mode RENAME TO premium_mode_old;

    -- Step 1b: Create the new simplified enum
    CREATE TYPE premium_mode AS ENUM ('FREE', 'PREMIUM');

    -- Step 1c: Temporarily convert column to VARCHAR so we can update values freely
    ALTER TABLE books ALTER COLUMN premium_mode TYPE VARCHAR(30);

    -- Step 1d: Migrate legacy values — both BOOK_PREMIUM and CHAPTER_PREMIUM → PREMIUM
    UPDATE books SET premium_mode = 'PREMIUM' WHERE premium_mode IN ('BOOK_PREMIUM', 'CHAPTER_PREMIUM');

    -- Step 1e: Ensure any unexpected values default to FREE (safety net)
    UPDATE books SET premium_mode = 'FREE' WHERE premium_mode NOT IN ('FREE', 'PREMIUM');

    -- Step 1f: Cast column back to new enum type
    ALTER TABLE books ALTER COLUMN premium_mode TYPE premium_mode USING premium_mode::premium_mode;

    -- Step 1g: Restore default
    ALTER TABLE books ALTER COLUMN premium_mode SET DEFAULT 'FREE';

    -- Step 1h: Drop the old enum type
    DROP TYPE premium_mode_old;
  END IF;
END $$;

-- ============================================================
-- SECTION 2: Ensure RLS is enabled on author_profiles
-- (001_initial_schema.sql omitted this table)
-- ============================================================

ALTER TABLE author_profiles ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- SECTION 3: Admin bypass RLS — books
-- ============================================================

DROP POLICY IF EXISTS "Admin can manage all books" ON books;
CREATE POLICY "Admin can manage all books" ON books
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
  );

-- ============================================================
-- SECTION 4: Admin bypass RLS — chapters
-- ============================================================

DROP POLICY IF EXISTS "Admin can manage all chapters" ON chapters;
CREATE POLICY "Admin can manage all chapters" ON chapters
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
  );

-- ============================================================
-- SECTION 5: Authors can manage chapters they own (via book ownership)
-- ============================================================

DROP POLICY IF EXISTS "Authors can manage own chapters" ON chapters;
CREATE POLICY "Authors can manage own chapters" ON chapters
  FOR ALL
  USING (
    book_id IN (
      SELECT id FROM books WHERE author_id IN (
        SELECT id FROM author_profiles WHERE user_id = auth.uid()
      )
    )
  );

-- ============================================================
-- SECTION 6: Admin can manage categories
-- ============================================================

DROP POLICY IF EXISTS "Admin can manage categories" ON categories;
CREATE POLICY "Admin can manage categories" ON categories
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
  );

-- ============================================================
-- SECTION 7: Author profiles RLS
-- ============================================================

DROP POLICY IF EXISTS "Author can view own profile" ON author_profiles;
CREATE POLICY "Author can view own profile" ON author_profiles
  FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Author can update own profile" ON author_profiles;
CREATE POLICY "Author can update own profile" ON author_profiles
  FOR UPDATE
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Author can insert own profile" ON author_profiles;
CREATE POLICY "Author can insert own profile" ON author_profiles
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Public can view author profiles" ON author_profiles;
CREATE POLICY "Public can view author profiles" ON author_profiles
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admin manages all author profiles" ON author_profiles;
CREATE POLICY "Admin manages all author profiles" ON author_profiles
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
  );

-- ============================================================
-- SECTION 8: Admin can manage all profiles
-- ============================================================

DROP POLICY IF EXISTS "Admin can view all profiles" ON profiles;
CREATE POLICY "Admin can view all profiles" ON profiles
  FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
  );

DROP POLICY IF EXISTS "Admin can update all profiles" ON profiles;
CREATE POLICY "Admin can update all profiles" ON profiles
  FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
  );

-- ============================================================
-- SECTION 9: Storage Buckets (create via Supabase Dashboard)
-- ============================================================
-- The following buckets must be created manually in the Supabase Dashboard
-- under Storage → New Bucket, with the settings below.
--
-- Bucket: covers
--   - Public: true
--   - Max file size: 5 MB
--   - Allowed MIME types: image/jpeg, image/png, image/webp
--
-- Bucket: chapters
--   - Public: false
--   - Max file size: 50 MB
--   - Allowed MIME types: application/pdf
--
-- Bucket: avatars
--   - Public: true
--   - Max file size: 5 MB
--   - Allowed MIME types: image/jpeg, image/png, image/webp
--
-- After creating the buckets, apply the Storage RLS policies below.

-- ============================================================
-- SECTION 10: Storage RLS Policies — covers (public bucket)
-- ============================================================

DROP POLICY IF EXISTS "Public can view covers" ON storage.objects;
CREATE POLICY "Public can view covers" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'covers');

DROP POLICY IF EXISTS "Authors can upload covers" ON storage.objects;
CREATE POLICY "Authors can upload covers" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'covers'
    AND EXISTS (SELECT 1 FROM author_profiles WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Authors can update own covers" ON storage.objects;
CREATE POLICY "Authors can update own covers" ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'covers'
    AND owner = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authors can delete own covers" ON storage.objects;
CREATE POLICY "Authors can delete own covers" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'covers'
    AND owner = auth.uid()::text
  );

DROP POLICY IF EXISTS "Admin can manage covers" ON storage.objects;
CREATE POLICY "Admin can manage covers" ON storage.objects
  FOR ALL
  USING (
    bucket_id = 'covers'
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
  );

-- ============================================================
-- SECTION 11: Storage RLS Policies — chapters (private bucket)
-- ============================================================

DROP POLICY IF EXISTS "Subscribers can view chapters" ON storage.objects;
CREATE POLICY "Subscribers can view chapters" ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'chapters'
    AND (
      -- Author can read their own chapter files
      owner = auth.uid()::text
      OR
      -- Admin bypass
      EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
      OR
      -- Subscribed reader (has active subscription to the book author)
      EXISTS (
        SELECT 1 FROM subscriptions s
        JOIN books b ON b.author_id = s.author_id
        WHERE s.subscriber_id = auth.uid()
          AND b.premium_mode = 'FREE'
      )
    )
  );

DROP POLICY IF EXISTS "Authors can upload chapters" ON storage.objects;
CREATE POLICY "Authors can upload chapters" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'chapters'
    AND EXISTS (SELECT 1 FROM author_profiles WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Authors can update own chapters" ON storage.objects;
CREATE POLICY "Authors can update own chapters" ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'chapters'
    AND owner = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authors can delete own chapters" ON storage.objects;
CREATE POLICY "Authors can delete own chapters" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'chapters'
    AND owner = auth.uid()::text
  );

DROP POLICY IF EXISTS "Admin can manage chapter files" ON storage.objects;
CREATE POLICY "Admin can manage chapter files" ON storage.objects
  FOR ALL
  USING (
    bucket_id = 'chapters'
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
  );

-- ============================================================
-- SECTION 12: Storage RLS Policies — avatars (public bucket)
-- ============================================================

DROP POLICY IF EXISTS "Public can view avatars" ON storage.objects;
CREATE POLICY "Public can view avatars" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users can upload own avatar" ON storage.objects;
CREATE POLICY "Users can upload own avatar" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid() IS NOT NULL
  );

DROP POLICY IF EXISTS "Users can update own avatar" ON storage.objects;
CREATE POLICY "Users can update own avatar" ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'avatars'
    AND owner = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can delete own avatar" ON storage.objects;
CREATE POLICY "Users can delete own avatar" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'avatars'
    AND owner = auth.uid()::text
  );

DROP POLICY IF EXISTS "Admin can manage avatars" ON storage.objects;
CREATE POLICY "Admin can manage avatars" ON storage.objects
  FOR ALL
  USING (
    bucket_id = 'avatars'
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
  );
