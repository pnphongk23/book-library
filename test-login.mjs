import { chromium } from "playwright";

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  console.log("Navigating...");
  await page.goto("http://localhost:3000/auth/login");
  console.log("Filling form...");
  await page.locator('input[type="email"]').fill("tolaphamnhuphong@gmail.com");
  await page.locator('input[type="password"]').fill("123456789");
  console.log("Submitting...");
  await page.locator('button:has-text("Đăng nhập")').click();
  console.log("Waiting 3s...");
  await page.waitForTimeout(3000);
  console.log("Current URL:", page.url());
  const errorText = await page.locator(".text-red-400").textContent().catch(() => "No error text found");
  console.log("Error specifically on UI (if any):", errorText);
  await browser.close();
})();
