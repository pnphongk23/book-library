import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-950 px-4 py-10">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.2),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(34,211,238,0.15),transparent_45%)]" />
      <div className="relative z-10 w-full max-w-md">{children}</div>
    </div>
  );
}
