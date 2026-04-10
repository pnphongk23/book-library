"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServer } from "@/lib/supabase/server";
import type {
  ActionResult,
  AuthorDashboardStats,
  AuthorPublicProfile,
  BookListItem,
  ReviewItem,
} from "@/types";

async function getCurrentAuthorId(): Promise<ActionResult<{ authorId: string }>> {
  try {
    const supabase = await createSupabaseServer();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    const { data: authorProfile } = await supabase
      .from("author_profiles")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (!authorProfile) return { success: false, error: "Bạn không phải tác giả" };

    return { success: true, data: { authorId: authorProfile.id } };
  } catch {
    return { success: false, error: "Không thể lấy thông tin tác giả" };
  }
}

export async function getAuthorProfile(
  authorId: string,
): Promise<ActionResult<AuthorPublicProfile>> {
  try {
    const supabase = await createSupabaseServer();

    const { data, error } = await supabase
      .from("author_profiles")
      .select("id, pen_name, bio, avatar_url, social_links, user_id, is_verified")
      .eq("id", authorId)
      .single();

    if (error || !data) {
      return { success: false, error: "Không tìm thấy tác giả" };
    }

    return { success: true, data: data as AuthorPublicProfile };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function getAuthorPublicProfile(
  authorId: string,
): Promise<ActionResult<AuthorPublicProfile>> {
  return getAuthorProfile(authorId);
}

export async function getAuthorOwnProfile(): Promise<ActionResult<AuthorPublicProfile>> {
  const authorResult = await getCurrentAuthorId();
  if (!authorResult.success) return authorResult;

  return getAuthorProfile(authorResult.data.authorId);
}

export async function getAuthorBooks(
  authorId: string,
): Promise<ActionResult<BookListItem[]>> {
  try {
    const supabase = await createSupabaseServer();

    const { data, error } = await supabase
      .from("books")
      .select(`
        id, title, slug, cover_image_url, description, is_premium, book_price_cents,
        author_profiles(pen_name),
        book_categories(categories(name, slug)),
        reviews(rating)
      `)
      .eq("author_id", authorId)
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    const books = (data ?? []).map((b) => {
      const rawReviews = (b as { reviews?: Array<{ rating: number }> }).reviews ?? [];
      const reviewCount = rawReviews.length;
      const avgRating = reviewCount
        ? rawReviews.reduce((sum, review) => sum + review.rating, 0) / reviewCount
        : null;

      return {
        ...b,
        avg_rating: avgRating,
        review_count: reviewCount,
      };
    });

    return { success: true, data: books as unknown as BookListItem[] };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function getAuthorOwnBooks(): Promise<ActionResult<BookListItem[]>> {
  const authorResult = await getCurrentAuthorId();
  if (!authorResult.success) return authorResult;

  return getAuthorBooks(authorResult.data.authorId);
}

export async function getAuthorDashboardStats(): Promise<ActionResult<AuthorDashboardStats>> {
  try {
    const authorResult = await getCurrentAuthorId();
    if (!authorResult.success) return authorResult;

    const supabase = await createSupabaseServer();
    const { authorId } = authorResult.data;

    const [booksRes, subscribersRes, reviewsRes] = await Promise.all([
      supabase
        .from("books")
        .select("id", { count: "exact", head: true })
        .eq("author_id", authorId),
      supabase
        .from("subscriptions")
        .select("id", { count: "exact", head: true })
        .eq("author_id", authorId),
      supabase
        .from("reviews")
        .select("id, rating, title, content, created_at, profiles(name, avatar_url), books!inner(author_id)")
        .eq("books.author_id", authorId)
        .eq("is_visible", true)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    const reviews = (reviewsRes.data ?? []) as unknown as ReviewItem[];
    const ratings = reviews.map((r) => r.rating);
    const avgRating = ratings.length > 0
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : null;

    return {
      success: true,
      data: {
        total_books: booksRes.count ?? 0,
        total_reviews: reviews.length,
        total_subscribers: subscribersRes.count ?? 0,
        avg_rating: avgRating,
        recent_reviews: reviews,
      },
    };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function getAuthorDashboard(): Promise<ActionResult<AuthorDashboardStats>> {
  return getAuthorDashboardStats();
}

export async function getAllAuthors(): Promise<ActionResult<AuthorPublicProfile[]>> {
  try {
    const supabase = await createSupabaseServer();

    const { data, error } = await supabase
      .from("author_profiles")
      .select("id, pen_name, bio, avatar_url, user_id, is_verified")
      .order("pen_name", { ascending: true });

    if (error) throw new Error(error.message);

    return { success: true, data: (data ?? []) as AuthorPublicProfile[] };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function createAuthorProfile(
  input: { pen_name: string; bio: string | null; avatar_url?: string | null },
): Promise<ActionResult<{ id: string }>> {
  try {
    const supabase = await createSupabaseServer();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    const { data: existing } = await supabase
      .from("author_profiles")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing) return { success: false, error: "Bạn đã đăng ký tác giả rồi" };

    const { data, error } = await supabase
      .from("author_profiles")
      .insert({
        user_id: user.id,
        pen_name: input.pen_name,
        bio: input.bio,
        avatar_url: input.avatar_url ?? null,
      })
      .select("id")
      .single();

    if (error) throw new Error(error.message);

    await supabase
      .from("profiles")
      .update({ role: "AUTHOR", updated_at: new Date().toISOString() })
      .eq("id", user.id);

    revalidatePath("/author/register");
    revalidatePath("/author/dashboard");
    revalidatePath("/author/books");

    return { success: true, data: { id: data.id }, message: "Đăng ký tác giả thành công" };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function registerAuthor(
  input: { pen_name: string; bio: string | null },
): Promise<ActionResult<{ id: string }>> {
  return createAuthorProfile(input);
}

export async function updateAuthorProfile(
  input: { pen_name?: string; bio?: string | null; avatar_url?: string | null; social_links?: Record<string, string> | null },
): Promise<ActionResult<{ id: string }>> {
  try {
    const authorResult = await getCurrentAuthorId();
    if (!authorResult.success) return authorResult;

    const supabase = await createSupabaseServer();
    const { authorId } = authorResult.data;

    const { error } = await supabase
      .from("author_profiles")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", authorId);

    if (error) throw new Error(error.message);

    revalidatePath("/author/edit");
    revalidatePath("/author/dashboard");
    revalidatePath("/author/books");

    return { success: true, data: { id: authorId }, message: "Cập nhật hồ sơ tác giả thành công" };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function getAuthorAllBooks(): Promise<ActionResult<Array<{
  id: string;
  title: string;
  slug: string;
  cover_image_url: string | null;
  is_published: boolean;
  is_premium: boolean;
  premium_mode: string;
  created_at: string;
  book_categories: Array<{ categories: { name: string; slug: string } }>;
  _chapter_count: number;
}>>> {
  const authorResult = await getCurrentAuthorId();
  if (!authorResult.success) return authorResult;

  const supabase = await createSupabaseServer();
  const { authorId } = authorResult.data;

  const { data, error } = await supabase
    .from("books")
    .select(`
      id, title, slug, cover_image_url, is_published, is_premium, premium_mode, created_at,
      book_categories(categories(name, slug)),
      chapters(id)
    `)
    .eq("author_id", authorId)
    .order("created_at", { ascending: false });

  if (error) return { success: false, error: error.message };

  const mapped = (data ?? []).map((b: any) => ({
    ...b,
    _chapter_count: (b.chapters ?? []).length,
    chapters: undefined,
  }));

  return { success: true, data: mapped };
}
