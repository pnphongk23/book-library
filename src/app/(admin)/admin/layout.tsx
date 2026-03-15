import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import AdminSidebar from "@/components/layout/AdminSidebar";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "ADMIN") redirect("/");

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <AdminSidebar />
      <main className="min-h-screen lg:pl-64">
        <div className="px-4 pb-10 pt-20 sm:px-6 lg:px-8">{children}</div>
      </main>
    </div>
  );
}
