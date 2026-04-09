import { createSupabaseServer } from "@/lib/supabase/server";
import type { AuthorProfile, Book, Profile } from "@/types/database.types";

type SupabaseClient = Awaited<ReturnType<typeof createSupabaseServer>>;
type User = NonNullable<
  Awaited<ReturnType<SupabaseClient["auth"]["getUser"]>>["data"]["user"]
>;

/* ──────────────────────────── Return types ──────────────────────────── */

type AuthSuccess<T> = { success: true; data: T };
type AuthError = { success: false; error: string };
type AuthResult<T> = AuthSuccess<T> | AuthError;

/* ──────────────────────────── ensureAuthenticated ───────────────────── */

export async function ensureAuthenticated(): Promise<
  AuthResult<{ user: User; profile: Profile; supabase: SupabaseClient }>
> {
  const supabase = await createSupabaseServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Vui lòng đăng nhập" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return { success: false, error: "Không tìm thấy thông tin tài khoản" };
  }

  if (!profile.is_active) {
    return { success: false, error: "Tài khoản đã bị khóa" };
  }

  return { success: true, data: { user, profile, supabase } };
}

/* ──────────────────────────── ensureAuthor ──────────────────────────── */

export async function ensureAuthor(): Promise<
  AuthResult<{
    user: User;
    profile: Profile;
    authorProfile: AuthorProfile | null;
    supabase: SupabaseClient;
  }>
> {
  const authResult = await ensureAuthenticated();
  if (!authResult.success) return authResult;

  const { user, profile, supabase } = authResult.data;

  if (profile.role !== "AUTHOR" && profile.role !== "ADMIN") {
    return { success: false, error: "Bạn không có quyền tác giả" };
  }

  const { data: authorProfile } = await supabase
    .from("author_profiles")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (!authorProfile) {
    // ADMIN bypass: admin doesn't need an author_profiles record
    if (profile.role === "ADMIN") {
      return { success: true, data: { user, profile, authorProfile: null, supabase } };
    }
    return { success: false, error: "Bạn chưa đăng ký tác giả" };
  }

  return { success: true, data: { user, profile, authorProfile, supabase } };
}

/* ──────────────────────────── ensureBookOwner ───────────────────────── */

export async function ensureBookOwner(bookId: string): Promise<
  AuthResult<{
    user: User;
    profile: Profile;
    authorProfile: AuthorProfile | null;
    book: Book;
    supabase: SupabaseClient;
  }>
> {
  const authorResult = await ensureAuthor();
  if (!authorResult.success) return authorResult;

  const { user, profile, authorProfile, supabase } = authorResult.data;

  const { data: book } = await supabase
    .from("books")
    .select("*")
    .eq("id", bookId)
    .single();

  if (!book) {
    return { success: false, error: "Không tìm thấy sách" };
  }

  // ADMIN bypass: admin can access any book regardless of ownership
  if (profile.role === "ADMIN") {
    return { success: true, data: { user, profile, authorProfile, book, supabase } };
  }

  // Non-admin without author profile (shouldn't happen after ensureAuthor, but guard anyway)
  if (!authorProfile) {
    return { success: false, error: "Bạn chưa đăng ký tác giả" };
  }

  if (book.author_id !== authorProfile.id) {
    return { success: false, error: "Bạn không có quyền với sách này" };
  }

  return { success: true, data: { user, profile, authorProfile, book, supabase } };
}

/* ──────────────────────────── ensureAdmin ───────────────────────────── */

export async function ensureAdmin(): Promise<
  AuthResult<{ user: User; profile: Profile; supabase: SupabaseClient }>
> {
  const authResult = await ensureAuthenticated();
  if (!authResult.success) return authResult;

  const { profile } = authResult.data;

  if (profile.role !== "ADMIN") {
    return { success: false, error: "Bạn không có quyền thực hiện thao tác này" };
  }

  return authResult;
}
