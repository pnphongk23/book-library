"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, Menu, Tag, Users, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "Dashboard", icon: BarChart3 },
  { href: "/admin/books", label: "Sách", icon: BookOpen },
  { href: "/admin/categories", label: "Danh mục", icon: Tag },
  { href: "/admin/users", label: "Người dùng", icon: Users },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        className="fixed left-4 top-20 z-40 rounded-xl border border-white/10 bg-gray-900/90 p-2 text-gray-200 lg:hidden"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      <aside
        className={cn(
          "fixed left-0 top-0 z-30 h-screen w-64 border-r border-white/10 bg-gray-950/90 p-4 backdrop-blur-xl transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <h2 className="mb-6 mt-2 px-2 text-lg font-semibold text-gray-100">Quản trị viên</h2>
        <nav className="space-y-2">
          {items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition",
                  active
                    ? "border border-violet-400/40 bg-violet-500/20 text-violet-200"
                    : "text-gray-300 hover:border hover:border-violet-400/30 hover:bg-gray-900/60",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}

export default AdminSidebar;
