"use client";

import { cn } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface CategoryMultiSelectProps {
  categories: Category[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  label?: string;
}

export default function CategoryMultiSelect({
  categories,
  selectedIds,
  onChange,
  label = "Danh mục",
}: CategoryMultiSelectProps) {
  function handleToggle(id: string) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((sid) => sid !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  }

  return (
    <div className="space-y-2">
      {label ? (
        <span className="block text-sm font-medium text-gray-200">{label}</span>
      ) : null}
      {categories.length === 0 ? (
        <p className="text-sm text-gray-500">Không có danh mục nào</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {categories.map((cat) => {
            const checked = selectedIds.includes(cat.id);
            return (
              <label
                key={cat.id}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors",
                  checked
                    ? "border-violet-500/60 bg-violet-500/10 text-violet-300"
                    : "border-gray-700 bg-gray-800/50 text-gray-300 hover:border-gray-600 hover:bg-gray-800",
                )}
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-gray-600 bg-gray-700 accent-violet-500 focus:ring-2 focus:ring-violet-500/30"
                  checked={checked}
                  onChange={() => handleToggle(cat.id)}
                />
                <span className="truncate">{cat.name}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
