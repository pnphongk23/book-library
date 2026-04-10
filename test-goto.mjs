import { chromium } from "playwright";
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  console.log("Navigating to login...");
  await page.goto("http://localhost:3000/auth/login");
  await page.locator('input[type="email"]').fill("tolaphamnhuphong@gmail.com");
  await page.locator('input[type="password"]').fill("12345678@Abc");
  await page.locator('button:has-text("Đăng nhập")').click();
  await page.waitForURL("**/", { timeout: 10000 });
  console.log("Logged in. Navigating to /author/books...");
  try {
    await page.goto("http://localhost:3000/author/books", { timeout: 15000 });
  } catch(e) {
    console.log("Goto failed:", e.message);
  }
  console.log("Current URL after goto:", page.url());
  await page.screenshot({ path: "test-goto.png" });
  await browser.close();
})();
