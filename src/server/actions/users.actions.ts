"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ensureAdmin } from "@/lib/auth-helpers";
import { createSupabaseServer } from "@/lib/supabase/server";
import type { ActionResult, PaginationResult, Role } from "@/types";

const updateUserRoleSchema = z.object({
  userId: z.string().uuid("Thiếu ID người dùng"),
  role: z.enum(["ADMIN", "AUTHOR", "READER"]),
});

export async function getUsers(
  page = 1,
  limit = 10,
): Promise<
  ActionResult<
    PaginationResult<{
      id: string;
      name: string;
      email: string;
      role: Role;
      is_active: boolean;
      created_at: string;
      updated_at: string;
    }>
  >
> {
  const adminResult = await ensureAdmin();
  if (!adminResult.success) return adminResult;

  const { supabase } = adminResult.data;

  const safePage = Math.max(1, page);
  const safeLimit = Math.max(1, Math.min(100, limit));
  const from = (safePage - 1) * safeLimit;
  const to = from + safeLimit - 1;

  try {
    const { data, count, error } = await supabase
      .from("profiles")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) throw new Error(error.message);

    const mappedData = (data ?? []).map((user: any) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as Role,
      is_active: user.is_active,
      created_at: user.created_at,
      updated_at: user.updated_at,
    }));

    return {
      success: true,
      data: {
        data: mappedData,
        total: count ?? 0,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil((count ?? 0) / safeLimit),
      },
    };
  } catch {
    return { success: false, error: "Không thể lấy danh sách người dùng" };
  }
}

export async function updateUserRole(
  userId: string,
  role: Role,
): Promise<ActionResult<{ id: string; role: Role }>> {
  const adminResult = await ensureAdmin();
  if (!adminResult.success) return adminResult;

  const { user, supabase } = adminResult.data;

  const parsed = updateUserRoleSchema.safeParse({ userId, role });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  // Prevent admin from demoting themselves
  if (parsed.data.userId === user.id && parsed.data.role !== "ADMIN") {
    return { success: false, error: "Không thể thay đổi vai trò của chính mình" };
  }

  try {
    const { data: updated, error } = await supabase
      .from("profiles")
      .update({ role: parsed.data.role, updated_at: new Date().toISOString() })
      .eq("id", parsed.data.userId)
      .select("id, role")
      .single();

    if (error) throw new Error(error.message);

    // If promoting to AUTHOR, auto-create author_profiles if not exists
    if (parsed.data.role === "AUTHOR") {
      // Get the target user's profile for pen_name
      const { data: targetProfile } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", parsed.data.userId)
        .single();

      // Check if author_profiles already exists
      const { data: existingAuthor } = await supabase
        .from("author_profiles")
        .select("id")
        .eq("user_id", parsed.data.userId)
        .maybeSingle();

      if (!existingAuthor && targetProfile) {
        await supabase.from("author_profiles").insert({
          user_id: parsed.data.userId,
          pen_name: targetProfile.name,
          is_verified: false,
        });
      }
    }
    // When demoting AUTHOR → READER: keep author_profiles (don't delete)

    revalidatePath("/admin/users");

    return {
      success: true,
      data: { id: updated.id, role: updated.role as Role },
      message: "Cập nhật vai trò thành công",
    };
  } catch {
    return { success: false, error: "Không thể cập nhật vai trò người dùng" };
  }
}

export async function toggleUserActive(
  userId: string,
): Promise<ActionResult<{ id: string; is_active: boolean }>> {
  const adminResult = await ensureAdmin();
  if (!adminResult.success) return adminResult;

  const { supabase } = adminResult.data;

  if (!userId) {
    return { success: false, error: "Thiếu ID người dùng" };
  }

  try {
    const { data: user, error: fetchError } = await supabase
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", userId)
      .single();

    if (fetchError || !user) {
      return { success: false, error: "Không tìm thấy người dùng" };
    }

    if (user.role === "ADMIN") {
      return { success: false, error: "Không thể vô hiệu hóa tài khoản ADMIN" };
    }

    const nextIsActive = !user.is_active;

    const { data: updated, error } = await supabase
      .from("profiles")
      .update({ is_active: nextIsActive, updated_at: new Date().toISOString() })
      .eq("id", user.id)
      .select("id, is_active")
      .single();

    if (error) throw new Error(error.message);

    revalidatePath("/admin/users");

    return {
      success: true,
      data: { id: updated.id, is_active: updated.is_active },
      message: updated.is_active ? "Đã kích hoạt người dùng" : "Đã vô hiệu hóa người dùng",
    };
  } catch {
    return { success: false, error: "Không thể thay đổi trạng thái người dùng" };
  }
}

export async function getUserProfile(): Promise<
  ActionResult<{ id: string; name: string; email: string; avatar_url: string | null; role: Role; created_at: string }>
> {
  try {
    const supabase = await createSupabaseServer();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    const { data, error } = await supabase
      .from("profiles")
      .select("id, name, email, avatar_url, role, created_at")
      .eq("id", user.id)
      .single();

    if (error || !data) return { success: false, error: "Không tìm thấy hồ sơ" };

    return { success: true, data: { ...data, role: data.role as Role } };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function updateUserProfile(
  input: { name?: string; avatar_url?: string | null },
): Promise<ActionResult<{ id: string }>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    const { error } = await supabase
      .from("profiles")
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq("id", user.id);

    if (error) throw new Error(error.message);

    revalidatePath("/profile");
    return { success: true, data: { id: user.id }, message: "Cập nhật hồ sơ thành công" };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

