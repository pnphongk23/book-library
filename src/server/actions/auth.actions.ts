"use server";

import { z } from "zod";

import { createSupabaseServer } from "@/lib/supabase/server";
import type { ActionResult } from "@/types";

const registerSchema = z.object({
  name: z.string().min(2, "Tên phải có ít nhất 2 ký tự"),
  email: z.string().email("Email không hợp lệ"),
  password: z
    .string()
    .min(8, "Mật khẩu phải có ít nhất 8 ký tự")
    .regex(/[A-Z]/, "Mật khẩu cần có ít nhất 1 chữ in hoa")
    .regex(/[a-z]/, "Mật khẩu cần có ít nhất 1 chữ thường")
    .regex(/[0-9]/, "Mật khẩu cần có ít nhất 1 chữ số"),
});

const loginSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

export async function registerUser(
  formData: FormData | { name: string; email: string; password: string },
): Promise<ActionResult<{ userId: string }>> {
  try {
    const raw =
      formData instanceof FormData
        ? {
            name: String(formData.get("name") ?? ""),
            email: String(formData.get("email") ?? ""),
            password: String(formData.get("password") ?? ""),
          }
        : formData;

    const parsed = registerSchema.safeParse(raw);

    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
    }

    const supabase = await createSupabaseServer();

    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { name: parsed.data.name },
      },
    });

    if (error) {
      if (error.message.includes("already registered")) {
        return { success: false, error: "Email đã được sử dụng" };
      }
      return { success: false, error: error.message };
    }

    return {
      success: true,
      data: { userId: data.user?.id ?? "" },
      message: "Đăng ký tài khoản thành công",
    };
  } catch {
    return { success: false, error: "Không thể đăng ký tài khoản" };
  }
}

export async function loginUser(
  formData: FormData | { email: string; password: string },
): Promise<ActionResult<{ ok: true }>> {
  try {
    const raw =
      formData instanceof FormData
        ? {
            email: String(formData.get("email") ?? ""),
            password: String(formData.get("password") ?? ""),
          }
        : formData;

    const parsed = loginSchema.safeParse(raw);

    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
    }

    const supabase = await createSupabaseServer();

    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      return { success: false, error: "Email hoặc mật khẩu không đúng" };
    }

    return {
      success: true,
      data: { ok: true },
      message: "Đăng nhập thành công",
    };
  } catch {
    return { success: false, error: "Không thể đăng nhập" };
  }
}

export async function logoutUser(): Promise<ActionResult<{ ok: true }>> {
  try {
    const supabase = await createSupabaseServer();
    await supabase.auth.signOut();
    return { success: true, data: { ok: true }, message: "Đã đăng xuất" };
  } catch {
    return { success: false, error: "Không thể đăng xuất" };
  }
}
