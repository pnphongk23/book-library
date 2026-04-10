"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ensureBookOwner } from "@/lib/auth-helpers";
import { createSupabaseServer } from "@/lib/supabase/server";
import { generateUniqueSlug, slugify } from "@/lib/utils";
import type { ActionResult, ChapterContent, ChapterListItem } from "@/types";
import type { Book, Chapter } from "@/types/database.types";

async function getBookSlugById(bookId: string): Promise<string | null> {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.from("books").select("slug").eq("id", bookId).maybeSingle();
  return data?.slug ?? null;
}

const createChapterSchema = z.object({
  title: z.string().min(2, "Tiêu đề chương phải có ít nhất 2 ký tự"),
  chapterOrder: z.number().int().min(1).optional(), // auto-calculate if omitted
  contentMarkdown: z.string().optional(),
  pdfFileUrl: z.string().url("Đường dẫn PDF không hợp lệ").optional().or(z.literal("")),
  isFreePreview: z.boolean().default(false),
});

const updateChapterSchema = createChapterSchema.partial();

export async function createChapter(
  bookId: string,
  input: z.infer<typeof createChapterSchema>,
): Promise<ActionResult<{ id: string }>> {
  const parsed = createChapterSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const authResult = await ensureBookOwner(bookId);
  if (!authResult.success) return { success: false, error: authResult.error };

  const { supabase, book } = authResult.data;

  try {
    const { title, contentMarkdown, pdfFileUrl, isFreePreview } = parsed.data;

    // Auto-generate unique slug scoped to this book
    const slug = await generateUniqueSlug(supabase, "chapters", slugify(title), {
      scopeColumn: "book_id",
      scopeValue: bookId,
    });

    // Auto-calculate chapter_order if not provided
    let chapterOrder = parsed.data.chapterOrder;
    if (!chapterOrder) {
      const { data: maxChapter } = await supabase
        .from("chapters")
        .select("chapter_order")
        .eq("book_id", bookId)
        .order("chapter_order", { ascending: false })
        .limit(1)
        .maybeSingle();
      chapterOrder = (maxChapter?.chapter_order ?? 0) + 1;
    }

    // Derive is_premium from book premium_mode and isFreePreview
    const isPremium = book.premium_mode === "PREMIUM" && !isFreePreview;

    const { data: chapter, error } = await supabase
      .from("chapters")
      .insert({
        book_id: bookId,
        title,
        slug,
        chapter_order: chapterOrder,
        content_markdown: contentMarkdown ?? null,
        pdf_file_url: pdfFileUrl || null,
        is_published: true,
        is_free_preview: isFreePreview,
        is_premium: isPremium,
        chapter_price_cents: null,
      })
      .select("id")
      .single();

    if (error) throw new Error(error.message);

    revalidatePath("/author/books");
    const bookSlug = await getBookSlugById(bookId);
    if (bookSlug) revalidatePath(`/books/${bookSlug}`);
    revalidatePath("/books");

    return {
      success: true,
      data: { id: chapter.id },
      message: "Tạo chương thành công",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Không thể tạo chương",
    };
  }
}

export async function updateChapter(
  chapterId: string,
  input: z.infer<typeof updateChapterSchema>,
): Promise<ActionResult<{ id: string }>> {
  const parsed = updateChapterSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu cập nhật không hợp lệ",
    };
  }

  // Fetch chapter first to get book_id
  const supabaseTemp = await createSupabaseServer();
  const { data: chapterMeta } = await supabaseTemp
    .from("chapters")
    .select("book_id")
    .eq("id", chapterId)
    .single();

  if (!chapterMeta) return { success: false, error: "Không tìm thấy chương" };

  const authResult = await ensureBookOwner(chapterMeta.book_id);
  if (!authResult.success) return { success: false, error: authResult.error };

  const { supabase, book } = authResult.data;

  try {
    const data = parsed.data;

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (data.title !== undefined) {
      updatePayload.title = data.title;
      // Re-generate unique slug when title changes
      updatePayload.slug = await generateUniqueSlug(
        supabase,
        "chapters",
        slugify(data.title),
        { excludeId: chapterId, scopeColumn: "book_id", scopeValue: chapterMeta.book_id },
      );
    }

    if (data.chapterOrder !== undefined) updatePayload.chapter_order = data.chapterOrder;
    if (data.contentMarkdown !== undefined) updatePayload.content_markdown = data.contentMarkdown;
    if (data.pdfFileUrl !== undefined) updatePayload.pdf_file_url = data.pdfFileUrl || null;

    if (data.isFreePreview !== undefined) {
      updatePayload.is_free_preview = data.isFreePreview;
      // Re-derive is_premium when isFreePreview changes
      updatePayload.is_premium = book.premium_mode === "PREMIUM" && !data.isFreePreview;
    }

    const { data: chapter, error } = await supabase
      .from("chapters")
      .update(updatePayload)
      .eq("id", chapterId)
      .select("id, book_id")
      .single();

    if (error) throw new Error(error.message);

    revalidatePath("/author/books");
    const bookSlug = await getBookSlugById(chapter.book_id);
    if (bookSlug) revalidatePath(`/books/${bookSlug}`);
    revalidatePath("/books");

    return {
      success: true,
      data: { id: chapter.id },
      message: "Cập nhật chương thành công",
    };
  } catch {
    return { success: false, error: "Không thể cập nhật chương" };
  }
}

export async function deleteChapter(
  chapterId: string,
): Promise<ActionResult<{ id: string }>> {
  // Fetch chapter first to get book_id
  const supabaseTemp = await createSupabaseServer();
  const { data: chapterMeta } = await supabaseTemp
    .from("chapters")
    .select("book_id")
    .eq("id", chapterId)
    .single();

  if (!chapterMeta) return { success: false, error: "Không tìm thấy chương" };

  const authResult = await ensureBookOwner(chapterMeta.book_id);
  if (!authResult.success) return { success: false, error: authResult.error };

  const { supabase, book } = authResult.data;

  try {
    const { error } = await supabase.from("chapters").delete().eq("id", chapterId);
    if (error) throw new Error(error.message);

    // Count remaining chapters for this book
    const { count } = await supabase
      .from("chapters")
      .select("id", { count: "exact", head: true })
      .eq("book_id", chapterMeta.book_id);

    let message = "Xóa chương thành công";

    // Auto-unpublish book if last chapter was deleted
    if ((count ?? 0) === 0 && book.is_published === true) {
      await supabase
        .from("books")
        .update({ is_published: false, updated_at: new Date().toISOString() })
        .eq("id", chapterMeta.book_id);
      message = "Chương cuối cùng đã bị xóa, sách đã chuyển về trạng thái draft";
    }

    revalidatePath("/author/books");
    const bookSlug = await getBookSlugById(chapterMeta.book_id);
    if (bookSlug) revalidatePath(`/books/${bookSlug}`);
    revalidatePath("/books");

    return {
      success: true,
      data: { id: chapterId },
      message,
    };
  } catch {
    return { success: false, error: "Không thể xóa chương" };
  }
}

export async function getChaptersByBookId(
  bookId: string,
): Promise<ActionResult<Chapter[]>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: chapters, error } = await supabase
      .from("chapters")
      .select("*")
      .eq("book_id", bookId)
      .order("chapter_order", { ascending: true });

    if (error) throw new Error(error.message);

    return { success: true, data: chapters ?? [] };
  } catch {
    return { success: false, error: "Không thể lấy danh sách chương" };
  }
}

export async function getBookWithChaptersList(
  bookId: string,
): Promise<ActionResult<{ book: Book; chapters: ChapterListItem[] }>> {
  try {
    const supabase = await createSupabaseServer();

    const [bookRes, chaptersRes] = await Promise.all([
      supabase.from("books").select("*").eq("id", bookId).single(),
      supabase
        .from("chapters")
        .select("id, title, slug, chapter_order, is_published, is_premium, is_free_preview")
        .eq("book_id", bookId)
        .order("chapter_order", { ascending: true }),
    ]);

    if (bookRes.error || !bookRes.data) {
      return { success: false, error: "Không tìm thấy sách" };
    }
    if (chaptersRes.error) {
      return { success: false, error: "Không thể lấy danh sách chương" };
    }

    return {
      success: true,
      data: {
        book: bookRes.data,
        chapters: (chaptersRes.data ?? []) as ChapterListItem[],
      },
    };
  } catch {
    return { success: false, error: "Không thể lấy thông tin sách và chương" };
  }
}

export async function getChapterForReading(
  bookSlug: string,
  chapterSlug: string,
): Promise<ActionResult<ChapterContent>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: chapter, error } = await supabase
      .from("chapters")
      .select(
        `id, title, slug, chapter_order, is_published, is_premium, is_free_preview,
         content_markdown, pdf_file_url,
         books!inner(id, title, slug, author_id, is_premium, premium_mode)`,
      )
      .eq("slug", chapterSlug)
      .eq("books.slug", bookSlug)
      .eq("is_published", true)
      .single();

    if (error || !chapter) {
      return { success: false, error: "Không tìm thấy chương" };
    }

    return { success: true, data: chapter as unknown as ChapterContent };
  } catch {
    return { success: false, error: "Không thể lấy thông tin chương" };
  }
}

export async function getChapterBySlug(
  bookSlug: string,
  chapterSlug: string,
): Promise<ActionResult<ChapterContent>> {
  return getChapterForReading(bookSlug, chapterSlug);
}

export async function getChapterById(
  bookId: string,
  chapterId: string,
): Promise<ActionResult<Chapter>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: chapter, error } = await supabase
      .from("chapters")
      .select("*")
      .eq("id", chapterId)
      .eq("book_id", bookId)
      .single();

    if (error || !chapter) {
      return { success: false, error: "Không tìm thấy chương" };
    }

    return { success: true, data: chapter };
  } catch {
    return { success: false, error: "Không thể lấy thông tin chương" };
  }
}

export type AdjacentChapter = {
  title: string;
  slug: string;
  is_premium: boolean;
  is_free_preview: boolean;
};

export type AdjacentChapters = {
  prev: AdjacentChapter | null;
  next: AdjacentChapter | null;
};

export async function getAdjacentChapters(
  bookId: string,
  currentOrder: number,
): Promise<ActionResult<AdjacentChapters>> {
  try {
    const supabase = await createSupabaseServer();

    const [prevRes, nextRes] = await Promise.all([
      supabase
        .from("chapters")
        .select("title, slug, is_premium, is_free_preview")
        .eq("book_id", bookId)
        .eq("is_published", true)
        .lt("chapter_order", currentOrder)
        .order("chapter_order", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("chapters")
        .select("title, slug, is_premium, is_free_preview")
        .eq("book_id", bookId)
        .eq("is_published", true)
        .gt("chapter_order", currentOrder)
        .order("chapter_order", { ascending: true })
        .limit(1)
        .maybeSingle(),
    ]);

    if (prevRes.error) throw new Error(prevRes.error.message);
    if (nextRes.error) throw new Error(nextRes.error.message);

    return {
      success: true,
      data: {
        prev: prevRes.data as AdjacentChapter | null,
        next: nextRes.data as AdjacentChapter | null,
      },
    };
  } catch {
    return { success: false, error: "Không thể lấy thông tin chương liền kề" };
  }
}
