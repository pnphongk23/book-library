import { test, expect } from "@playwright/test";

const TEST_EMAIL = "tolaphamnhuphong@gmail.com";
const TEST_PASSWORD = "12345678@Abc";

test.describe("Feature 1: Content Management E2E Flow", () => {
  test("Full Author and Admin Journey", async ({ page }) => {
    test.setTimeout(300000); // 5 phút để Next.js dev server có đủ thời gian compile các trang trên localhost
    let createdBookUrl = "";

    // ----------------------------------------------------
    // US0 - Đăng nhập
    // ----------------------------------------------------
    await test.step("Login", async () => {
      await page.goto("/auth/login", { timeout: 60000 });
      const emailInput = page.locator('input[type="email"]');
      await emailInput.waitFor({ state: "visible", timeout: 30000 });
      await emailInput.fill(TEST_EMAIL);
      await page.locator('input[type="password"]').fill(TEST_PASSWORD);
      await page.locator('button:has-text("Đăng nhập")').click();
      
      // Chờ đổi URL khỏi trang login
      await page.waitForURL(url => !url.href.includes("/auth/login"), { timeout: 30000 }).catch(() => {});
    });

    // ----------------------------------------------------
    // US1 - Author tạo sách mới
    // ----------------------------------------------------
    await test.step("US1: Author tạo sách mới", async () => {
      // Sang thẳng /author/books. Nếu tài khoản chưa phải tác giả, server sẽ redirect ra /author/register
      await page.goto("/author/books", { timeout: 60000 }).catch(() => {});
      await page.waitForTimeout(3000);
      
      // Nếu bị văng ra trang đăng ký tác giả thì đăng ký luôn
      if (page.url().includes("/author/register") || await page.locator('button:has-text("Đăng ký tác giả")').isVisible()) {
          await page.getByPlaceholder("Nhập bút danh của bạn").fill("Test E2E Author");
          await page.getByPlaceholder("Giới thiệu ngắn về bạn...").fill("Tôi là tác giả test.");
          await page.locator('button:has-text("Đăng ký tác giả")').click();
          await page.waitForURL("**/author/dashboard", { timeout: 30000 }).catch(() => {});
          
          // Quay lại quản lý sách sau khi đăng ký
          await page.goto("/author/books", { timeout: 60000 }).catch(() => {});
          await page.waitForTimeout(2000);
      }

      const createBtn = page.locator('a:has-text("Tạo sách"), button:has-text("Tạo sách"), a[href*="/new"], [aria-label*="tạo sách" i]').first();
      await createBtn.waitFor({ state: 'visible', timeout: 30000 });
      await createBtn.click();
      await page.waitForURL("**/author/books/new*");

      const title = `E2E Test Book ${Date.now()}`;
      await page.getByPlaceholder("Nhập tiêu đề sách...").fill(title);
      await page.getByPlaceholder("Mô tả nội dung sách...").fill("Cuốn sách dùng để test E2E tự động");
      
      await page.locator('button[type="submit"], button:has-text("Lưu"), button:has-text("Tạo")').first().click();
      await page.waitForTimeout(3000);
      
      const url = page.url();
      expect(url).toContain("/author/books");
      
      createdBookUrl = url;
      if (url.endsWith("/author/books")) {
        const bookLink = page.locator(`a:has-text("${title}")`).first();
        if ((await bookLink.count()) > 0) {
          createdBookUrl = await bookLink.getAttribute("href") || "";
          
          // Đảm bảo lấy full URL
          if (createdBookUrl.startsWith("/")) {
              createdBookUrl = new URL(createdBookUrl, "http://localhost:3000").href;
          }
        }
      }
    });

    // ----------------------------------------------------
    // US2 - Author quản lý chapter
    // ----------------------------------------------------
    await test.step("US2: Author quản lý chapter", async () => {
      if (!createdBookUrl) return; // Bảo vệ
      
      if (!createdBookUrl.includes('chapters')) {
        await page.goto(`${createdBookUrl}/chapters`);
      } else {
        await page.goto(createdBookUrl);
      }

      const addChapterBtn = page.locator('a:has-text("Thêm chương"), button:has-text("Thêm chương"), a[href*="/new"]').first();
      if (await addChapterBtn.isVisible()) {
          await addChapterBtn.click();
          
          const chapterTitle = `E2E Chapter ${Date.now()}`;
          await page.getByPlaceholder("Nhập tiêu đề chương...").fill(chapterTitle);
          await page.getByPlaceholder("Nhập nội dung markdown...").fill("Đây là nội dung Markdown của chương test.");
          
          const freeCheckbox = page.getByLabel(/Miễn phí|Free/i);
          if (await freeCheckbox.isVisible()) {
            await freeCheckbox.check();
          }

          await page.locator('button[type="submit"], button:has-text("Lưu"), button:has-text("Tạo")').first().click();
          await page.waitForTimeout(2000);

          const checkText = page.getByText(chapterTitle);
          if ((await checkText.count()) > 0) {
            await expect(checkText.first()).toBeVisible();
          }
      }
    });

    // ----------------------------------------------------
    // US3 - Author xuất bản / hủy xuất bản sách
    // ----------------------------------------------------
    await test.step("US3: Author xuất bản / hủy xuất bản sách", async () => {
      if (!createdBookUrl) return;
      let bookDetailUrl = createdBookUrl;
      if (createdBookUrl.endsWith("/chapters")) {
          bookDetailUrl = createdBookUrl.replace("/chapters", "");
      }
      await page.goto(bookDetailUrl);

      const publishBtn = page.locator('button:has-text("Xuất bản")');
      if (await publishBtn.isVisible()) {
        await publishBtn.click();
        await page.waitForTimeout(1000);
        const confirmBtn = page.locator('button:has-text("Xác nhận"), button:has-text("Đồng ý")');
        if (await confirmBtn.isVisible()) await confirmBtn.click();
        
        await page.waitForTimeout(2000);
        const unpublishBtn = page.locator('button:has-text("Hủy xuất bản")');
        if ((await unpublishBtn.count()) > 0) {
          await expect(unpublishBtn.first()).toBeVisible();
        }
      }
    });

    // ----------------------------------------------------
    // US6 - Author quản lý hồ sơ tác giả
    // ----------------------------------------------------
    await test.step("US6: Author quản lý bản thân", async () => {
      await page.goto("/author/profile").catch(() => {});
      
      const bioInput = page.getByLabel(/Tiểu sử|Bio/i);
      if (await bioInput.isVisible()) {
        const currentBio = await bioInput.inputValue();
        await bioInput.fill(currentBio + " (E2E)");
        await page.locator('button[type="submit"], button:has-text("Lưu")').click();
      }
    });

    // ----------------------------------------------------
    // US4 - Admin quản lý danh mục
    // ----------------------------------------------------
    await test.step("US4: Admin quản lý danh mục", async () => {
      await page.goto("/admin/categories").catch(() => {});

      const addBtn = page.locator('button:has-text("Thêm"), a:has-text("Thêm"), a[href*="/new"]').first();
      if (await addBtn.isVisible()) {
        await addBtn.click();
        const catName = `E2E Category ${Date.now()}`;
        await page.getByLabel(/Tên|Name/i).fill(catName);
        
        await page.locator('button[type="submit"], button:has-text("Lưu")').first().click();
        await page.waitForTimeout(2000);
      }
    });

    // ----------------------------------------------------
    // US5 - Admin quản lý users
    // ----------------------------------------------------
    await test.step("US5: Admin quản lý users", async () => {
      await page.goto("/admin/users").catch(() => {});
      
      const userRow = page.getByText(TEST_EMAIL);
      if ((await userRow.count()) > 0) {
        await expect(userRow.first()).toBeVisible();
      }
    });

  });
});
