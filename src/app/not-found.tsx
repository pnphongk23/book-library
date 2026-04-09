import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gray-950 px-4 text-center">
      <h1 className="text-6xl font-bold text-gray-100">404</h1>
      <p className="text-lg text-gray-400">Trang bạn tìm không tồn tại.</p>
      <Link
        href="/"
        className="rounded-xl bg-violet-600 px-6 py-3 font-medium text-white transition hover:bg-violet-500"
      >
        Về trang chủ
      </Link>
    </div>
  );
}
