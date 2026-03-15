import { NextRequest, NextResponse } from "next/server";

import { createSupabaseServer } from "@/lib/supabase/server";

const VALID_FORMATS = ["PDF", "MARKDOWN", "MIXED"] as const;
type FormatType = (typeof VALID_FORMATS)[number];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const q = searchParams.get("q")?.trim() ?? "";
    const category = searchParams.get("category")?.trim() ?? "";
    const format = searchParams.get("format")?.trim() ?? "";
    const premium = searchParams.get("premium")?.trim() ?? "";
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = Math.max(1, Math.min(50, Number(searchParams.get("limit") ?? 10)));
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const supabase = await createSupabaseServer();

    let query = supabase
      .from("books")
      .select(
        `*, author_profiles!inner(*, profiles!inner(*)), book_categories(categories(*))`,
        { count: "exact" },
      )
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .range(from, to);

    if (q) {
      query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
    }
    if (VALID_FORMATS.includes(format as FormatType)) {
      query = query.eq("format_type", format);
    }
    if (premium === "true") query = query.eq("is_premium", true);
    if (premium === "false") query = query.eq("is_premium", false);
    if (category) {
      // Filter by category slug via book_categories join
      query = query.eq("book_categories.categories.slug", category);
    }

    const { data: books, count, error } = await query;

    if (error) throw new Error(error.message);

    return NextResponse.json({
      success: true,
      data: books,
      pagination: {
        total: count ?? 0,
        page,
        limit,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Không thể tìm kiếm sách" },
      { status: 500 },
    );
  }
}
