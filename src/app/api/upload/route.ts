import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB for images
const MAX_PDF_SIZE = 50 * 1024 * 1024; // 50MB for PDFs

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServer();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: "Vui lòng đăng nhập" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "ADMIN" && profile?.role !== "AUTHOR") {
      return NextResponse.json(
        { success: false, error: "Bạn không có quyền tải tệp" },
        { status: 403 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: "Không tìm thấy tệp tải lên" }, { status: 400 });
    }

    const isImage = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
    const isPdf = file.type === "application/pdf";
    const maxSize = isPdf ? MAX_PDF_SIZE : MAX_IMAGE_SIZE;

    if (file.size > maxSize) {
      const limitStr = isPdf ? "50MB" : "5MB";
      return NextResponse.json(
        { success: false, error: `Kích thước tệp vượt quá giới hạn ${limitStr}` },
        { status: 413 },
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json({ success: false, error: "Định dạng tệp không được hỗ trợ" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const ext = path.extname(file.name || "").toLowerCase() || (file.type === "application/pdf" ? ".pdf" : ".bin");
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, safeName);
    await writeFile(filePath, buffer);

    return NextResponse.json({
      success: true,
      data: {
        fileName: safeName,
        url: `/uploads/${safeName}`,
        size: file.size,
        type: file.type,
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Tải tệp lên thất bại" }, { status: 500 });
  }
}
