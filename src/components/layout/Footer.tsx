import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-gray-950/80 py-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm text-gray-400 sm:flex-row sm:px-6 lg:px-8">
        <p>© {new Date().getFullYear()} BookLibrary. Bảo lưu mọi quyền.</p>
        <div className="flex items-center gap-4">
          <Link href="/books" className="hover:text-gray-200">Sách</Link>
          <Link href="/library" className="hover:text-gray-200">Thư viện</Link>
          <Link href="/auth/login" className="hover:text-gray-200">Đăng nhập</Link>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
