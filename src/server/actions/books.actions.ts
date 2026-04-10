"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ensureAuthor, ensureBookOwner } from "@/lib/auth-helpers";
import { createSupabaseServer } from "@/lib/supabase/server";
import { generateUniqueSlug, slugify } from "@/lib/utils";
import type {
  ActionResult,
  BookDetail,
  BookFilters,
  BookListItem,
  FeaturedBook,
  PaginationResult,
} from "@/types";
import type { Book } from "@/types/database.types";

const createBookSchema = z.object({
  authorId: z.string().uuid().optional(), // ADMIN can specify; AUTHOR auto-set
  title: z.string().min(2, "Tiêu đề phải có ít nhất 2 ký tự"),
  description: z.string().optional(),
  coverImageUrl: z.string().url("Ảnh bìa không hợp lệ").optional().or(z.literal("")),
  formatType: z.enum(["PDF", "MARKDOWN", "MIXED"]),
  premiumMode: z.enum(["FREE", "PREMIUM"]).default("FREE"),
  bookPriceCents: z.number().int().min(0).optional(),
  pdfFileUrl: z.string().url("Đường dẫn PDF không hợp lệ").optional().or(z.literal("")),
  categoryIds: z.array(z.string().uuid()).optional(),
});

const updateBookSchema = createBookSchema.omit({ authorId: true }).partial();

export async function createBook(
  input: z.infer<typeof createBookSchema>,
): Promise<ActionResult<{ id: string }>> {
  const authResult = await ensureAuthor();
  if (!authResult.success) return authResult;

  const parsed = createBookSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  try {
    const { authorProfile, supabase } = authResult.data;

    // Determine author_id based on role
    let authorId: string;
    if (authorProfile) {
      // AUTHOR: always use their own profile id (ignore any authorId input)
      authorId = authorProfile.id;
    } else {
      // ADMIN bypass: authorProfile is null
      if (parsed.data.authorId) {
        authorId = parsed.data.authorId;
      } else {
        return { success: false, error: "Admin phải chọn tác giả" };
      }
    }

    const slug = await generateUniqueSlug(supabase, "books", slugify(parsed.data.title));

    // Derive is_premium and book_price_cents from premiumMode
    const isPremium = parsed.data.premiumMode === "PREMIUM";
    let bookPriceCents: number;
    if (isPremium) {
      if (!parsed.data.bookPriceCents || parsed.data.bookPriceCents <= 0) {
        return { success: false, error: "Sách premium phải có giá lớn hơn 0" };
      }
      bookPriceCents = parsed.data.bookPriceCents;
    } else {
      // FREE mode: force price to 0
      bookPriceCents = 0;
    }

    const { data: book, error } = await supabase
      .from("books")
      .insert({
        author_id: authorId,
        title: parsed.data.title,
        slug,
        description: parsed.data.description ?? null,
        cover_image_url: parsed.data.coverImageUrl || null,
        format_type: parsed.data.formatType,
        premium_mode: parsed.data.premiumMode,
        is_published: false, // Always draft on create
        is_premium: isPremium,
        book_price_cents: bookPriceCents,
        pdf_file_url: parsed.data.pdfFileUrl || null,
        published_at: null,
      })
      .select("id, slug")
      .single();

    if (error) throw new Error(error.message);

    if (parsed.data.categoryIds?.length && book) {
      await supabase.from("book_categories").insert(
        parsed.data.categoryIds.map((categoryId: string) => ({
          book_id: book.id,
          category_id: categoryId,
        })),
      );
    }

    revalidatePath("/admin/books");
    revalidatePath("/author/books");
    revalidatePath("/books");
    revalidatePath(`/books/${book.slug}`);
    revalidatePath("/");

    return {
      success: true,
      data: { id: book.id },
      message: "Tạo sách thành công",
    };
  } catch {
    return { success: false, error: "Không thể tạo sách" };
  }
}

export async function updateBook(
  bookId: string,
  input: z.infer<typeof updateBookSchema>,
): Promise<ActionResult<{ id: string }>> {
  const authResult = await ensureBookOwner(bookId);
  if (!authResult.success) return authResult;

  const parsed = updateBookSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu cập nhật không hợp lệ",
    };
  }

  try {
    const { book: currentBook, supabase } = authResult.data;
    const data = parsed.data;

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (data.title !== undefined) {
      updatePayload.title = data.title;
      // Re-generate slug when title changes
      updatePayload.slug = await generateUniqueSlug(
        supabase,
        "books",
        slugify(data.title),
        { excludeId: bookId },
      );
    }

    if (data.description !== undefined) updatePayload.description = data.description;
    if (data.coverImageUrl !== undefined) updatePayload.cover_image_url = data.coverImageUrl || null;
    if (data.formatType !== undefined) updatePayload.format_type = data.formatType;

    if (data.premiumMode !== undefined) {
      updatePayload.premium_mode = data.premiumMode;
      const isPremium = data.premiumMode === "PREMIUM";
      updatePayload.is_premium = isPremium;
      if (!isPremium) {
        // FREE mode: force price to 0
        updatePayload.book_price_cents = 0;
      } else if (data.bookPriceCents !== undefined) {
        updatePayload.book_price_cents = data.bookPriceCents;
      }
    } else if (data.bookPriceCents !== undefined) {
      updatePayload.book_price_cents = data.bookPriceCents;
    }

    if (data.pdfFileUrl !== undefined) updatePayload.pdf_file_url = data.pdfFileUrl || null;

    // authorId is intentionally excluded from updatePayload (immutable)

    const { data: updatedBook, error } = await supabase
      .from("books")
      .update(updatePayload)
      .eq("id", bookId)
      .select("id, slug")
      .single();

    if (error) throw new Error(error.message);
    if (!updatedBook) {
      return { success: false, error: "Không thể cập nhật sách" };
    }

    if (data.categoryIds) {
      await supabase.from("book_categories").delete().eq("book_id", bookId);
      if (data.categoryIds.length > 0) {
        await supabase.from("book_categories").insert(
          data.categoryIds.map((categoryId: string) => ({
            book_id: bookId,
            category_id: categoryId,
          })),
        );
      }
    }

    revalidatePath("/admin/books");
    revalidatePath("/author/books");
    revalidatePath("/books");
    revalidatePath(`/books/${currentBook.slug}`);
    revalidatePath(`/books/${updatedBook.slug}`);
    revalidatePath("/");

    return {
      success: true,
      data: { id: bookId },
      message: "Cập nhật sách thành công",
    };
  } catch {
    return { success: false, error: "Không thể cập nhật sách" };
  }
}

export async function deleteBook(bookId: string): Promise<ActionResult<{ id: string }>> {
  const authResult = await ensureBookOwner(bookId);
  if (!authResult.success) return authResult;

  try {
    const { book, supabase } = authResult.data;

    // Count completed purchases to decide soft vs hard delete
    const { count } = await supabase
      .from("purchases")
      .select("*", { count: "exact", head: true })
      .eq("book_id", bookId)
      .eq("status", "COMPLETED");

    if ((count ?? 0) > 0) {
      // Soft delete: unpublish instead of deleting
      const { error } = await supabase
        .from("books")
        .update({ is_published: false, updated_at: new Date().toISOString() })
        .eq("id", bookId);

      if (error) throw new Error(error.message);

      revalidatePath("/admin/books");
      revalidatePath("/author/books");
      revalidatePath("/books");
      revalidatePath(`/books/${book.slug}`);
      revalidatePath("/");

      return {
        success: true,
        data: { id: bookId },
        message: "Sách đã có lượt mua, đã chuyển về trạng thái ẩn",
      };
    }

    // Hard delete
    const { error } = await supabase.from("books").delete().eq("id", bookId);

    if (error) throw new Error(error.message);

    revalidatePath("/admin/books");
    revalidatePath("/author/books");
    revalidatePath("/books");
    revalidatePath(`/books/${(book as Book).slug}`);
    revalidatePath("/");

    return {
      success: true,
      data: { id: bookId },
      message: "Xóa sách thành công",
    };
  } catch {
    return { success: false, error: "Không thể xóa sách" };
  }
}

export async function togglePublishBook(
  bookId: string,
): Promise<ActionResult<{ id: string; is_published: boolean }>> {
  const authResult = await ensureBookOwner(bookId);
  if (!authResult.success) return authResult;

  try {
    const { book, supabase } = authResult.data;
    const currentlyPublished = (book as Book).is_published;

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (!currentlyPublished) {
      // Publishing: validate that at least 1 chapter exists
      const { count } = await supabase
        .from("chapters")
        .select("*", { count: "exact", head: true })
        .eq("book_id", bookId);

      if ((count ?? 0) === 0) {
        return { success: false, error: "Sách cần có ít nhất 1 chương trước khi xuất bản" };
      }

      updatePayload.is_published = true;
      updatePayload.published_at = new Date().toISOString();
    } else {
      // Unpublishing
      updatePayload.is_published = false;
    }

    const { error } = await supabase
      .from("books")
      .update(updatePayload)
      .eq("id", bookId);

    if (error) throw new Error(error.message);

    const newState = !currentlyPublished;

    revalidatePath("/admin/books");
    revalidatePath("/author/books");
    revalidatePath("/books");
    revalidatePath(`/books/${(book as Book).slug}`);
    revalidatePath("/");

    return {
      success: true,
      data: { id: bookId, is_published: newState },
      message: newState ? "Xuất bản sách thành công" : "Đã ẩn sách",
    };
  } catch {
    return { success: false, error: "Không thể thay đổi trạng thái xuất bản" };
  }
}

export async function getBooks(
  filters: BookFilters = {},
): Promise<ActionResult<PaginationResult<Book>>> {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.max(1, Math.min(50, filters.limit ?? 10));
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  try {
    const supabase = await createSupabaseServer();

    let query = supabase
      .from("books")
      .select(
        `*, author_profiles(*, profiles(*)), book_categories(categories(*))`,
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (filters.q) {
      query = query.or(`title.ilike.%${filters.q}%,description.ilike.%${filters.q}%`);
    }
    if (filters.category) {
      query = query.eq("book_categories.category_id", filters.category);
    }
    if (filters.format) query = query.eq("format_type", filters.format);
    if (filters.premium === "true") query = query.eq("is_premium", true);
    if (filters.premium === "false") query = query.eq("is_premium", false);
    if (filters.authorId) query = query.eq("author_id", filters.authorId);
    if (filters.isPublished !== undefined) query = query.eq("is_published", filters.isPublished);

    const { data, count, error } = await query;

    if (error) throw new Error(error.message);

    return {
      success: true,
      data: {
        data: data ?? [],
        total: count ?? 0,
        page,
        limit,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
    };
  } catch {
    return { success: false, error: "Không thể lấy danh sách sách" };
  }
}

export async function getPublishedBooks(
  filters: BookFilters = {},
): Promise<ActionResult<PaginationResult<BookListItem>>> {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.max(1, Math.min(50, filters.limit ?? 12));
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  try {
    const supabase = await createSupabaseServer();

    let categoryId: string | null = null;
    if (filters.category) {
      const { data: category } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", filters.category)
        .maybeSingle();

      if (!category) {
        return {
          success: true,
          data: { data: [], total: 0, page, limit, totalPages: 0 },
        };
      }
      categoryId = category.id;
    }

    let query = supabase
      .from("books")
      .select(
        `id, title, slug, cover_image_url, description, is_premium, book_price_cents,
         author_profiles(pen_name),
         book_categories(categories(name, slug)),
         reviews(rating)`,
        { count: "exact" },
      )
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (filters.q) {
      query = query.or(`title.ilike.%${filters.q}%,description.ilike.%${filters.q}%`);
    }
    if (filters.format) query = query.eq("format_type", filters.format);
    if (filters.premium === "true") query = query.eq("is_premium", true);
    if (filters.premium === "false") query = query.eq("is_premium", false);
    if (categoryId) query = query.eq("book_categories.category_id", categoryId);

    const { data, count, error } = await query;
    if (error) throw new Error(error.message);

    const mapped = (data ?? []).map((item) => {
      const rawReviews = (item as { reviews?: Array<{ rating: number }> }).reviews ?? [];
      const reviewCount = rawReviews.length;
      const avgRating =
        reviewCount > 0
          ? rawReviews.reduce((sum, review) => sum + review.rating, 0) / reviewCount
          : null;

      return {
        id: item.id,
        title: item.title,
        slug: item.slug,
        cover_image_url: item.cover_image_url,
        description: item.description,
        is_premium: item.is_premium,
        book_price_cents: item.book_price_cents,
        author_profiles: item.author_profiles,
        book_categories: item.book_categories,
        avg_rating: avgRating,
        review_count: reviewCount,
      };
    });

    return {
      success: true,
      data: {
        data: mapped as unknown as BookListItem[],
        total: count ?? 0,
        page,
        limit,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
    };
  } catch {
    return { success: false, error: "Không thể lấy danh sách sách đã xuất bản" };
  }
}

export async function getBookDetailBySlug(
  slug: string,
): Promise<ActionResult<BookDetail>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: book, error: bookError } = await supabase
      .from("books")
      .select(
        `id, title, slug, description, cover_image_url, format_type, premium_mode,
         is_published, is_premium, book_price_cents, published_at, created_at,
         author_profiles(id, pen_name, bio, avatar_url, user_id),
         book_categories(categories(name, slug)),
         reviews(id, rating, title, content, created_at, profiles(name, avatar_url))`,
      )
      .eq("slug", slug)
      .eq("is_published", true)
      .single();

    if (bookError || !book) {
      return { success: false, error: "Không tìm thấy sách" };
    }

    const { data: chapters, error: chaptersError } = await supabase
      .from("chapters")
      .select("id, title, slug, chapter_order, is_published, is_premium, is_free_preview")
      .eq("book_id", book.id)
      .eq("is_published", true)
      .order("chapter_order", { ascending: true });

    if (chaptersError) {
      return { success: false, error: "Không thể lấy danh sách chương" };
    }

    return {
      success: true,
      data: {
        ...(book as unknown as BookDetail),
        chapters: (chapters ?? []) as BookDetail["chapters"],
      },
    };
  } catch {
    return { success: false, error: "Không thể lấy thông tin sách" };
  }
}

export async function getBookBySlug(slug: string): Promise<ActionResult<BookDetail>> {
  return getBookDetailBySlug(slug);
}

export async function getBookById(bookId: string): Promise<ActionResult<Book>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: book, error } = await supabase
      .from("books")
      .select("*")
      .eq("id", bookId)
      .single();

    if (error || !book) {
      return { success: false, error: "Không tìm thấy sách" };
    }

    return { success: true, data: book };
  } catch {
    return { success: false, error: "Không thể lấy thông tin sách" };
  }
}

export async function getFeaturedBooks(
  limit = 8,
): Promise<ActionResult<FeaturedBook[]>> {
  try {
    const supabase = await createSupabaseServer();

    const { data, error } = await supabase
      .from("books")
      .select("id, title, slug, cover_image_url, author_profiles(pen_name)")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);

    return { success: true, data: (data ?? []) as unknown as FeaturedBook[] };
  } catch {
    return { success: false, error: "Không thể lấy danh sách sách nổi bật" };
  }
}
