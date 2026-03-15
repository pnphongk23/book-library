import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync } from "fs";
import { resolve } from "path";
import { execSync } from "child_process";

// 1. Load env
const content = readFileSync(resolve(__dirname, "../.env.local"), "utf-8");
const env: Record<string, string> = {};
for (const line of content.split("\n")) {
  const t = line.trim();
  if (t && !t.startsWith("#")) {
    const eq = t.indexOf("=");
    if (eq !== -1) env[t.slice(0, eq)] = t.slice(eq + 1);
  }
}
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL!;
const DB_PASS = "admin123456"; // Mật khẩu default Supabase local hoặc bạn đổi thành mật khẩu remote database
const DB_HOST = "db.njbblqqxwyinoenynodd.supabase.co"; // Trích xuất từ URL
const DB_URL = `postgresql://postgres.[njbblqqxwyinoenynodd]:${DB_PASS}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`;

console.log("Xin hãy chạy SQL snippet trên giao diện Supabase Dashboard → SQL Editor.");
console.log("Vì lý do bảo mật, Supabase JS Client (REST API) KHÔNG CHO PHÉP chạy lệnh DDL (như CREATE FUNCTION / TRIGGER).");
