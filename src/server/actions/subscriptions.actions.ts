"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServer } from "@/lib/supabase/server";
import type { ActionResult } from "@/types";

export async function toggleSubscription(
  authorId: string,
): Promise<ActionResult<{ subscribed: boolean }>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Vui lòng đăng nhập" };

    const { data: existing } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("subscriber_id", user.id)
      .eq("author_id", authorId)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from("subscriptions")
        .delete()
        .eq("id", existing.id);
      if (error) throw new Error(error.message);

      revalidatePath(`/authors/${authorId}`);
      return { success: true, data: { subscribed: false }, message: "Đã hủy theo dõi" };
    }

    const { error } = await supabase
      .from("subscriptions")
      .insert({ subscriber_id: user.id, author_id: authorId });
    if (error) throw new Error(error.message);

    revalidatePath(`/authors/${authorId}`);
    return { success: true, data: { subscribed: true }, message: "Đã theo dõi tác giả" };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

export async function checkSubscription(
  authorId: string,
): Promise<ActionResult<{ subscribed: boolean }>> {
  try {
    const supabase = await createSupabaseServer();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: true, data: { subscribed: false } };

    const { data } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("subscriber_id", user.id)
      .eq("author_id", authorId)
      .maybeSingle();

    return { success: true, data: { subscribed: !!data } };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}
