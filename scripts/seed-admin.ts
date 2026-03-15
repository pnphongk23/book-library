/**
 * Seed script: Tạo tài khoản admin cho Book Library
 *
 * Chạy: npx tsx scripts/seed-admin.ts
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

// Đọc .env.local thủ công (không cần dotenv package)
function loadEnv(filePath: string): Record<string, string> {
  const env: Record<string, string> = {};
  const content = readFileSync(filePath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    env[trimmed.slice(0, eqIdx)] = trimmed.slice(eqIdx + 1);
  }
  return env;
}

const env = loadEnv(resolve(__dirname, "../.env.local"));

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("❌ Thiếu SUPABASE_URL hoặc SERVICE_ROLE_KEY trong .env.local");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ── Config ──────────────────────────────────────────
const ADMIN_EMAIL = "admin@booklibrary.com";
const ADMIN_PASSWORD = "Admin@123456";
const ADMIN_NAME = "Admin BookLibrary";

async function main() {
  console.log("🚀 Bắt đầu seed admin user...\n");

  // 1. Tạo user qua Supabase Auth Admin API
  console.log(`📧 Tạo user: ${ADMIN_EMAIL}`);
  const { data: authData, error: authError } =
    await supabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { name: ADMIN_NAME },
    });

  if (authError) {
    if (authError.message.includes("already been registered")) {
      console.log("⚠️  User đã tồn tại, tiến hành update role...");
      const { data: listData } = await supabase.auth.admin.listUsers();
      const existingUser = listData?.users?.find(
        (u) => u.email === ADMIN_EMAIL
      );
      if (existingUser) {
        await updateRole(existingUser.id);
      }
      return;
    }
    console.error("❌ Lỗi tạo user:", authError.message);
    process.exit(1);
  }

  const userId = authData.user.id;
  console.log(`✅ User đã tạo: ${userId}`);

  // 2. Đợi trigger tạo profile
  console.log("⏳ Đợi trigger tạo profile...");
  await new Promise((r) => setTimeout(r, 2000));

  // 3. Update role thành ADMIN
  await updateRole(userId);
}

async function updateRole(userId: string) {
  const { error: updateError } = await supabase
    .from("profiles")
    .update({ role: "ADMIN", name: ADMIN_NAME })
    .eq("id", userId);

  if (updateError) {
    console.error("❌ Lỗi update role:", updateError.message);
    process.exit(1);
  }

  console.log("✅ Role đã cập nhật thành ADMIN\n");
  console.log("╔══════════════════════════════════════╗");
  console.log("║     🔐 ADMIN ACCOUNT CREATED         ║");
  console.log("╠══════════════════════════════════════╣");
  console.log(`║  Email:    ${ADMIN_EMAIL.padEnd(24)}║`);
  console.log(`║  Password: ${ADMIN_PASSWORD.padEnd(24)}║`);
  console.log(`║  Role:     ADMIN                     ║`);
  console.log("╚══════════════════════════════════════╝");
  console.log("\n🌐 Đăng nhập tại: http://localhost:3000/auth/login");
  console.log("📊 Admin panel:   http://localhost:3000/admin\n");
}

main().catch((err) => {
  console.error("❌ Lỗi không xác định:", err);
  process.exit(1);
});
