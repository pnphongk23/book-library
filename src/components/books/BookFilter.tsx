"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Filter } from "lucide-react";
import Select from "@/components/ui/Select";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type BookFilterProps = {
  categories: Category[];
};

export function BookFilter({ categories }: BookFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedCategory = searchParams.get("category") ?? "";
  const selectedFormat = searchParams.get("format") ?? "";
  const premium = searchParams.get("premium") === "true";

  const setParam = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value) params.delete(key);
    else params.set(key, value);
    params.set("page", "1");
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <aside className="glass-light rounded-2xl border border-white/10 bg-gray-900/40 p-4 backdrop-blur-xl">
      <div className="mb-4 flex items-center gap-2 text-gray-100">
        <Filter className="h-4 w-4" />
        <h3 className="font-semibold">Bộ lọc</h3>
      </div>

      <div className="space-y-4">
        <div>
          <p className="mb-2 text-sm font-medium text-gray-200">Danh mục</p>
          <div className="space-y-2">
            {categories.map((category) => (
              <label key={category.id} className="flex cursor-pointer items-center gap-2 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={selectedCategory === category.slug}
                  onChange={(e) => setParam("category", e.target.checked ? category.slug : null)}
                  className="h-4 w-4 rounded border-gray-600 bg-gray-800 text-violet-500"
                />
                {category.name}
              </label>
            ))}
          </div>
        </div>

        <Select label="Định dạng" value={selectedFormat} onChange={(e) => setParam("format", e.target.value || null)}>
          <option value="">Tất cả</option>
          <option value="MARKDOWN">Markdown</option>
          <option value="PDF">PDF</option>
          <option value="MIXED">Mixed</option>
        </Select>

        <label className="flex items-center gap-2 text-sm text-gray-300">
          <input
            type="checkbox"
            checked={premium}
            onChange={(e) => setParam("premium", e.target.checked ? "true" : null)}
            className="h-4 w-4 rounded border-gray-600 bg-gray-800 text-violet-500"
          />
          Chỉ hiện sách premium
        </label>
      </div>
    </aside>
  );
}

export default BookFilter;
