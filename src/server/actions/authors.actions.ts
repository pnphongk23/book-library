"use server";

import { createSupabaseServer } from "@/lib/supabase/server";
import type {
  ActionResult,
  AuthorDashboardStats,
  AuthorPublicProfile,
  BookListItem,
  ReviewItem,
} from "@/types";

export async function getAuthorPublicProfile(
  authorId: string,
): Promise<ActionResult<AuthorPublicProfile>> {
  try {
    const supabase = await createSupabaseServer();

    const { data, error } = await supabase
      .from("author_profiles")
      .select("id, pen_name, bio, avatar_url, user_id, is_verified")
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
        book_categories(categories(name, slug))
      `)
      .eq("author_id", authorId)
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    const books = (data ?? []).map((b) => ({
      ...b,
      avg_rating: null,
      review_count: 0,
    }));

    return { success: true, data: books as unknown as BookListItem[] };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function getAuthorDashboard(): Promise<ActionResult<AuthorDashboardStats>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    const { data: authorProfile } = await supabase
      .from("author_profiles")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (!authorProfile) {
      return { success: false, error: "Bạn không phải tác giả" };
    }

    const [booksRes, subscribersRes, reviewsRes] = await Promise.all([
      supabase
        .from("books")
        .select("id", { count: "exact", head: true })
        .eq("author_id", authorProfile.id),
      supabase
        .from("subscriptions")
        .select("id", { count: "exact", head: true })
        .eq("author_id", authorProfile.id),
      supabase
        .from("reviews")
        .select("id, rating, title, content, created_at, profiles(name, avatar_url), books!inner(author_id)")
        .eq("books.author_id", authorProfile.id)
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

export async function registerAuthor(
  input: { pen_name: string; bio: string | null },
): Promise<ActionResult<{ id: string }>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    // Check if already registered
    const { data: existing } = await supabase
      .from("author_profiles")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing) return { success: false, error: "Bạn đã đăng ký tác giả rồi" };

    const { data, error } = await supabase
      .from("author_profiles")
      .insert({ user_id: user.id, pen_name: input.pen_name, bio: input.bio })
      .select("id")
      .single();

    if (error) throw new Error(error.message);

    // Update profile role to AUTHOR
    await supabase
      .from("profiles")
      .update({ role: "AUTHOR", updated_at: new Date().toISOString() })
      .eq("id", user.id);

    return { success: true, data: { id: data.id }, message: "Đăng ký tác giả thành công" };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

