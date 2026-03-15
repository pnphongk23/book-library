"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
};

export function Pagination({ currentPage, totalPages }: PaginationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (totalPages <= 1) return null;

  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    router.push(`${pathname}?${params.toString()}`);
  };

  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <nav className="mt-8 flex items-center justify-center gap-2">
      <button
        className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/10 px-3 text-sm text-gray-300 disabled:opacity-40"
        onClick={() => goToPage(currentPage - 1)}
        disabled={currentPage <= 1}
      >
        <ChevronLeft className="h-4 w-4" /> Trước
      </button>

      <div className="flex items-center gap-1">
        {pages.map((page) => (
          <button
            key={page}
            onClick={() => goToPage(page)}
            className={cn(
              "h-9 min-w-9 rounded-xl border px-3 text-sm transition",
              page === currentPage
                ? "border-violet-400 bg-violet-500/20 text-violet-200"
                : "border-white/10 text-gray-300 hover:border-violet-400/50",
            )}
          >
            {page}
          </button>
        ))}
      </div>

      <button
        className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/10 px-3 text-sm text-gray-300 disabled:opacity-40"
        onClick={() => goToPage(currentPage + 1)}
        disabled={currentPage >= totalPages}
      >
        Sau <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

export default Pagination;
