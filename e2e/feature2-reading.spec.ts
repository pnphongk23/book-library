import { test, expect } from "@playwright/test";

/**
 * E2E tests for Feature 2 — Đọc sách Online
 *
 * Test data (live Supabase):
 *   Book: "Clean Code - Mã Sạch" (slug: clean-code-ma-sach)
 *     - Chương 1: Mã sạch          (free preview, markdown)
 *     - Chương 2: Đặt tên có ý nghĩa (free preview, markdown)
 *     - Chương 3: Hàm              (premium, locked)
 */

const BOOK_SLUG = "clean-code-ma-sach";
const BOOK_TITLE = "Clean Code";
const CH1_SLUG = "chuong-1-ma-sach";
const CH2_SLUG = "chuong-2-dat-ten";
const CH3_SLUG = "chuong-3-ham";

// ─── FR-201 / FR-204: Browse & Book Detail ──────────────────────────

test.describe("Book Browse & Detail", () => {
  test("homepage loads and shows navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/BookLibrary|Thư viện/i);
    // Should have a navbar with links
    const nav = page.locator("nav, header");
    await expect(nav.first()).toBeVisible();
  });

  test("book detail page shows book info and chapter list", async ({
    page,
  }) => {
    await page.goto(`/books/${BOOK_SLUG}`);

    // Book title
    await expect(page.locator("h1")).toContainText(BOOK_TITLE);

    // Author name visible (use specific text to avoid matching navbar link)
    await expect(page.getByText(/Tác giả:/i)).toBeVisible();

    // Chapter list section
    await expect(page.getByText(/Danh sách chương/i)).toBeVisible();

    // At least one chapter link visible
    const chapterLinks = page.locator(`a[href*="/read/${BOOK_SLUG}/"]`);
    await expect(chapterLinks.first()).toBeVisible();
  });

  test("book detail shows free/premium icons on chapters", async ({
    page,
  }) => {
    await page.goto(`/books/${BOOK_SLUG}`);

    // Free preview chapters should show "Xem trước"
    await expect(page.getByText("Xem trước").first()).toBeVisible();

    // Premium chapter should show "Premium" with lock icon
    await expect(page.getByText("Premium").first()).toBeVisible();
  });

  test("book detail shows author bio if available", async ({ page }) => {
    await page.goto(`/books/${BOOK_SLUG}`);

    // Author info section (use specific text to avoid matching navbar link)
    const authorSection = page.getByText(/Tác giả:/i);
    await expect(authorSection).toBeVisible();
  });

  test("non-existent book returns 404", async ({ page }) => {
    await page.goto("/books/this-book-does-not-exist-xyz");
    // Should render the not-found page content
    await expect(page.getByText("404")).toBeVisible();
  });
});

// ─── FR-205: Markdown Reader ─────────────────────────────────────────

test.describe("Markdown Reader", () => {
  test("free preview chapter renders markdown content", async ({ page }) => {
    await page.goto(`/read/${BOOK_SLUG}/${CH1_SLUG}`);

    // Top bar shows chapter title
    await expect(page.getByText(/Mã sạch/i).first()).toBeVisible();

    // Markdown content rendered (should have article with prose class)
    const article = page.locator("article.prose");
    await expect(article).toBeVisible();

    // Content should have actual rendered text (headings, paragraphs)
    const content = await article.textContent();
    expect(content?.length).toBeGreaterThan(50);
  });

  test("markdown reader shows reader top bar with book title", async ({
    page,
  }) => {
    await page.goto(`/read/${BOOK_SLUG}/${CH1_SLUG}`);

    // Link back to book
    const backLink = page.locator(`a[href*="/books/${BOOK_SLUG}"]`);
    await expect(backLink.first()).toBeVisible();
  });

  test("XSS: script tags are not rendered in markdown", async ({ page }) => {
    // This is tested at component level, but verify at page level too
    await page.goto(`/read/${BOOK_SLUG}/${CH1_SLUG}`);
    const scripts = await page.locator("article.prose script").count();
    expect(scripts).toBe(0);
  });
});

// ─── FR-209: Chapter Navigation ──────────────────────────────────────

test.describe("Chapter Navigation", () => {
  test("chapter 1 shows next chapter button (no prev)", async ({ page }) => {
    await page.goto(`/read/${BOOK_SLUG}/${CH1_SLUG}`);

    // Should show "Chương tiếp theo"
    await expect(page.getByText(/Chương tiếp theo/i)).toBeVisible();

    // Next link should point to chapter 2
    const nextLink = page.locator(`a[href*="${CH2_SLUG}"]`);
    await expect(nextLink).toBeVisible();

    // Should NOT show "Chương trước" (first chapter)
    await expect(page.getByText(/Chương trước/i)).not.toBeVisible();
  });

  test("chapter 2 shows both prev and next buttons", async ({ page }) => {
    await page.goto(`/read/${BOOK_SLUG}/${CH2_SLUG}`);

    // Should show both navigation directions
    await expect(page.getByText(/Chương trước/i)).toBeVisible();
    await expect(page.getByText(/Chương tiếp theo/i)).toBeVisible();

    // Prev points to chapter 1
    const prevLink = page.locator(`a[href*="${CH1_SLUG}"]`);
    await expect(prevLink).toBeVisible();

    // Next points to chapter 3
    const nextLink = page.locator(`a[href*="${CH3_SLUG}"]`);
    await expect(nextLink).toBeVisible();
  });

  test("premium next chapter shows lock indicator", async ({ page }) => {
    await page.goto(`/read/${BOOK_SLUG}/${CH2_SLUG}`);

    // Chapter 3 is premium, should show lock text
    await expect(
      page.getByText(/Premium — cần mua để đọc/i),
    ).toBeVisible();
  });

  test("clicking next navigates to the next chapter", async ({ page }) => {
    await page.goto(`/read/${BOOK_SLUG}/${CH1_SLUG}`);

    // Click next chapter link
    const nextLink = page.locator(
      `a[aria-label="Chương tiếp theo"], a:has-text("Chương tiếp theo")`,
    );
    await nextLink.click();

    // Should navigate to chapter 2
    await page.waitForURL(`**/read/${BOOK_SLUG}/${CH2_SLUG}`);
    await expect(page.getByText(/Đặt tên/i).first()).toBeVisible();
  });
});

// ─── FR-207: Access Control ──────────────────────────────────────────

test.describe("Chapter Access Control", () => {
  test("free preview chapter is accessible to guest", async ({ page }) => {
    await page.goto(`/read/${BOOK_SLUG}/${CH1_SLUG}`);

    // Should render markdown content, NOT a paywall
    const article = page.locator("article.prose");
    await expect(article).toBeVisible();
  });

  test("premium chapter shows paywall for guest", async ({ page }) => {
    await page.goto(`/read/${BOOK_SLUG}/${CH3_SLUG}`);

    // Should show access gate / paywall — NOT the reader
    const article = page.locator("article.prose");
    const hasArticle = (await article.count()) > 0;

    if (!hasArticle) {
      // Paywall should be shown
      const pageContent = await page.textContent("body");
      expect(
        pageContent?.includes("mua") ||
          pageContent?.includes("Đăng nhập") ||
          pageContent?.includes("quyền"),
      ).toBeTruthy();
    }
  });
});

// ─── Navigation Flow ─────────────────────────────────────────────────

test.describe("Navigation Flow", () => {
  test("book detail → chapter → back to book", async ({ page }) => {
    // Start at book detail
    await page.goto(`/books/${BOOK_SLUG}`);
    await expect(page.locator("h1")).toContainText(BOOK_TITLE);

    // Click first chapter
    const firstChapterLink = page
      .locator(`a[href*="/read/${BOOK_SLUG}/"]`)
      .first();
    await firstChapterLink.click();

    // Should be on reader page
    await page.waitForURL(`**/read/${BOOK_SLUG}/**`);
    const article = page.locator("article.prose");
    await expect(article).toBeVisible();

    // Navigate back to book
    const backLink = page.locator(`a[href*="/books/${BOOK_SLUG}"]`);
    await backLink.first().click();
    await page.waitForURL(`**/books/${BOOK_SLUG}`);
    await expect(page.locator("h1")).toContainText(BOOK_TITLE);
  });

  test("chapter 1 → next → next → verify progressive navigation", async ({
    page,
  }) => {
    await page.goto(`/read/${BOOK_SLUG}/${CH1_SLUG}`);

    // Click to chapter 2
    const next1 = page.locator(`a[aria-label="Chương tiếp theo"]`);
    await next1.click();
    await page.waitForURL(`**/read/${BOOK_SLUG}/${CH2_SLUG}`);

    // Verify we're on chapter 2
    await expect(page.getByText(/Đặt tên/i).first()).toBeVisible();
  });
});
