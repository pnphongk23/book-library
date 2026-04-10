"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { getCategoryBookCount, deleteCategory } from "@/server/actions/categories.actions";

interface CategoryDeleteButtonProps {
  categoryId: string;
  categoryName: string;
}

export default function CategoryDeleteButton({ categoryId, categoryName }: CategoryDeleteButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleDelete() {
    setError("");
    startTransition(async () => {
      // First check book count
      const countResult = await getCategoryBookCount(categoryId);

      if (!countResult.success) {
        setError(countResult.error ?? "Có lỗi xảy ra");
        return;
      }

      const bookCount = countResult.data.count;

      if (bookCount > 0) {
        // Show confirmation dialog
        const confirmed = window.confirm(
          `Danh mục "${categoryName}" có ${bookCount} sách. Xác nhận xóa?`
        );
        if (!confirmed) return;
      }

      // Proceed with deletion (force=true)
      const deleteResult = await deleteCategory(categoryId, true);

      if (!deleteResult.success) {
        setError(deleteResult.error ?? "Không thể xóa danh mục");
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleDelete}
        disabled={isPending}
        className="rounded-lg border border-red-500/40 p-2 text-red-300 hover:bg-red-500/10 disabled:opacity-50 transition-colors"
        title="Xóa"
      >
        <Trash2 className="h-4 w-4" />
      </button>
      {error && <span className="text-xs text-red-400">{error}</span>}
    </div>
  );
}
