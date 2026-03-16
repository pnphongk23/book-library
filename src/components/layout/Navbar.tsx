"use client";

import Link from "next/link";
import { Menu, Search, X, Library, User } from "lucide-react";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import Button from "@/components/ui/Button";

type NavbarProps = {
  user: { id: string; name: string; email: string; avatar_url: string | null } | null;
};

const links = [
  { href: "/", label: "Trang chủ" },
  { href: "/books", label: "Sách" },
  { href: "/author/dashboard", label: "Tác giả" },
];

export function Navbar({ user }: NavbarProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowser();
    await supabase.auth.signOut();
    router.refresh();
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-gray-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="text-xl font-bold bg-gradient-to-r from-fuchsia-500 via-violet-500 to-cyan-400 bg-clip-text text-transparent">
          BookLibrary
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "text-sm transition",
                pathname === link.href ? "text-violet-300" : "text-gray-300 hover:text-gray-100",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <button className="rounded-xl border border-white/10 p-2 text-gray-300 hover:border-violet-400/50">
            <Search className="h-4 w-4" />
          </button>

          {user ? (
            <>
              <Button href="/library" variant="ghost" size="sm" icon={<Library className="h-4 w-4" />}>
                Thư viện
              </Button>
              <Button href="/profile" variant="secondary" size="sm" icon={<User className="h-4 w-4" />}>
                {user.name || "Tài khoản"}
              </Button>
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                Đăng xuất
              </Button>
            </>
          ) : (
            <Button href="/auth/login" size="sm">
              Đăng nhập
            </Button>
          )}
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-xl border border-white/10 p-2 text-gray-200 md:hidden"
          aria-label="Mở menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-white/10 bg-gray-950/95 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-xl px-3 py-2 text-sm",
                  pathname === link.href ? "bg-violet-500/20 text-violet-200" : "text-gray-300",
                )}
              >
                {link.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link href="/library" onClick={() => setOpen(false)} className="rounded-xl px-3 py-2 text-sm text-gray-300">
                  Thư viện của tôi
                </Link>
                <button
                  onClick={handleSignOut}
                  className="rounded-xl border border-white/10 px-3 py-2 text-left text-sm text-gray-300"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <Link href="/auth/login" onClick={() => setOpen(false)} className="rounded-xl bg-violet-600 px-3 py-2 text-sm text-white">
                Đăng nhập
              </Link>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}

export default Navbar;
