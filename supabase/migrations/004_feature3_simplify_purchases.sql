-- Migration 004: Feature 3 — Simplify purchases table
-- Removes CHAPTER purchase support, simplifies to BOOK-only with COMPLETED status.
-- Guarded with DO blocks for idempotent re-runs.

-- ============================================================
-- STEP 1: Clean up any CHAPTER purchases (data migration)
-- ============================================================
DELETE FROM purchases WHERE target_type = 'CHAPTER';

-- ============================================================
-- STEP 2: Drop column target_type
-- ============================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'purchases' AND column_name = 'target_type'
  ) THEN
    ALTER TABLE purchases DROP COLUMN target_type;
  END IF;
END $$;

-- ============================================================
-- STEP 3: Drop column chapter_id
-- ============================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'purchases' AND column_name = 'chapter_id'
  ) THEN
    ALTER TABLE purchases DROP COLUMN chapter_id;
  END IF;
END $$;

-- ============================================================
-- STEP 4: Drop column updated_at (COMPLETED is final)
-- ============================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'purchases' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE purchases DROP COLUMN updated_at;
  END IF;
END $$;

-- ============================================================
-- STEP 5: Make book_id NOT NULL
-- ============================================================
DO $$
BEGIN
  -- Remove any rows with NULL book_id (shouldn't exist after step 1)
  DELETE FROM purchases WHERE book_id IS NULL;

  -- Set NOT NULL constraint if not already
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'purchases' AND column_name = 'book_id' AND is_nullable = 'YES'
  ) THEN
    ALTER TABLE purchases ALTER COLUMN book_id SET NOT NULL;
  END IF;
END $$;

-- ============================================================
-- STEP 6: Add UNIQUE constraint (user_id, book_id)
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'purchases_user_id_book_id_key'
  ) THEN
    -- Delete duplicates keeping oldest purchase per (user_id, book_id)
    DELETE FROM purchases p1
    USING purchases p2
    WHERE p1.user_id = p2.user_id
      AND p1.book_id = p2.book_id
      AND p1.created_at > p2.created_at;

    ALTER TABLE purchases ADD CONSTRAINT purchases_user_id_book_id_key UNIQUE (user_id, book_id);
  END IF;
END $$;

-- ============================================================
-- STEP 7: Add composite index for fast access control check
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_purchases_user_book ON purchases(user_id, book_id);

-- ============================================================
-- STEP 8: Drop enum purchase_target_type if exists
-- ============================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'purchase_target_type') THEN
    DROP TYPE purchase_target_type;
  END IF;
END $$;

-- ============================================================
-- STEP 9: Update all existing purchases to COMPLETED
-- (cleanup before potential enum shrink)
-- ============================================================
UPDATE purchases SET status = 'COMPLETED' WHERE status != 'COMPLETED';
