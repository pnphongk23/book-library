"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ensureAdmin } from "@/lib/auth-helpers";
import { createSupabaseServer } from "@/lib/supabase/server";
import { generateUniqueSlug } from "@/lib/utils";
import type { ActionResult } from "@/types";
import type { Category } from "@/types/database.types";

const categorySchema = z.object({
  name: z.string().min(2, "Tên danh mục phải có ít nhất 2 ký tự"),
  description: z.string().max(500, "Mô tả tối đa 500 ký tự").optional(),
});

export async function getCategoryBookCount(
  categoryId: string,
): Promise<ActionResult<{ count: number }>> {
  const authResult = await ensureAdmin();
  if (!authResult.success) return authResult;

  const { supabase } = authResult.data;

  try {
    const { data, error } = await supabase
      .from("book_categories")
      .select("*", { count: "exact", head: true })
      .eq("category_id", categoryId);

    if (error) throw new Error(error.message);

    return { success: true, data: { count: data?.length ?? 0 } };
  } catch {
    return { success: false, error: "Không thể lấy số lượng sách" };
  }
}

export async function createCategory(
  input: z.infer<typeof categorySchema>,
): Promise<ActionResult<{ id: string }>> {
  const authResult = await ensureAdmin();
  if (!authResult.success) return authResult;

  const { supabase } = authResult.data;

  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  try {
    const slug = await generateUniqueSlug(supabase, "categories", parsed.data.name);

    const { data: category, error } = await supabase
      .from("categories")
      .insert({
        name: parsed.data.name,
        slug,
        description: parsed.data.description ?? null,
      })
      .select("id")
      .single();

    if (error) throw new Error(error.message);

    revalidatePath("/admin/categories");
    revalidatePath("/");

    return { success: true, data: { id: category.id }, message: "Tạo danh mục thành công" };
  } catch {
    return { success: false, error: "Không thể tạo danh mục" };
  }
}

export async function updateCategory(
  categoryId: string,
  input: Partial<z.infer<typeof categorySchema>>,
): Promise<ActionResult<{ id: string }>> {
  const authResult = await ensureAdmin();
  if (!authResult.success) return authResult;

  const { supabase } = authResult.data;

  const parsed = categorySchema.partial().safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu cập nhật không hợp lệ",
    };
  }

  try {
    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (parsed.data.name) {
      updatePayload.name = parsed.data.name;
      updatePayload.slug = await generateUniqueSlug(supabase, "categories", parsed.data.name, {
        excludeId: categoryId,
      });
    }
    if (parsed.data.description !== undefined) {
      updatePayload.description = parsed.data.description;
    }

    const { error } = await supabase.from("categories").update(updatePayload).eq("id", categoryId);

    if (error) throw new Error(error.message);

    revalidatePath("/admin/categories");
    revalidatePath("/");

    return { success: true, data: { id: categoryId }, message: "Cập nhật danh mục thành công" };
  } catch {
    return { success: false, error: "Không thể cập nhật danh mục" };
  }
}

export async function deleteCategory(
  categoryId: string,
  force: boolean = false,
): Promise<ActionResult<{ id: string; bookCount?: number }>> {
  const authResult = await ensureAdmin();
  if (!authResult.success) return authResult;

  const { supabase } = authResult.data;

  try {
    // Check book count if not forcing deletion
    if (!force) {
      const { data: bookCategories, error: countError } = await supabase
        .from("book_categories")
        .select("*", { count: "exact", head: true })
        .eq("category_id", categoryId);

      if (countError) throw new Error(countError.message);

      const count = bookCategories?.length ?? 0;
      if (count > 0) {
        return {
          success: false,
          error: `Danh mục đang có ${count} sách. Xác nhận xóa?`,
          data: { id: categoryId, bookCount: count },
        } as any;
      }
    }

    const { error } = await supabase.from("categories").delete().eq("id", categoryId);

    if (error) throw new Error(error.message);

    revalidatePath("/admin/categories");
    revalidatePath("/");

    return { success: true, data: { id: categoryId }, message: "Xóa danh mục thành công" };
  } catch {
    return { success: false, error: "Không thể xóa danh mục" };
  }
}

export async function getAllCategories(): Promise<ActionResult<Category[]>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: categories, error } = await supabase
      .from("categories")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw new Error(error.message);

    return { success: true, data: categories ?? [] };
  } catch {
    return { success: false, error: "Không thể lấy danh sách danh mục" };
  }
}

export async function getPopularCategories(
  limit = 8,
): Promise<ActionResult<Category[]>> {
  try {
    const supabase = await createSupabaseServer();

    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug, description, created_at, updated_at, book_categories(book_id)");

    if (error) throw new Error(error.message);

    const sorted = (data ?? [])
      .map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        created_at: category.created_at,
        updated_at: category.updated_at,
        usageCount: Array.isArray(category.book_categories) ? category.book_categories.length : 0,
      }))
      .sort((a, b) => b.usageCount - a.usageCount)
      .slice(0, limit)
      .map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        created_at: category.created_at,
        updated_at: category.updated_at,
      } as Category));

    return { success: true, data: sorted };
  } catch {
    return { success: false, error: "Không thể lấy danh mục phổ biến" };
  }
}
