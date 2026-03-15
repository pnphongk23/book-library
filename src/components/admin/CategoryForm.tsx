"use client";

import { useMemo, useState, useTransition } from "react";
import { createCategory, updateCategory } from "@/server/actions/categories.actions";
import { slugify } from "@/lib/utils";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";

type CategoryFormProps = {
  initialValues?: {
    id?: string;
    name?: string;
    description?: string;
  };
};

export function CategoryForm({ initialValues }: CategoryFormProps) {
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState(initialValues?.name ?? "");
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const [message, setMessage] = useState("");

  const autoSlug = useMemo(() => slugify(name), [name]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");

    startTransition(async () => {
      try {
        if (initialValues?.id) {
          const result = await updateCategory(initialValues.id, { name, description });
          setMessage(result.success ? "Cập nhật danh mục thành công." : result.error);
        } else {
          const result = await createCategory({ name, description });
          setMessage(result.success ? "Tạo danh mục thành công." : result.error);
        }
      } catch {
        setMessage("Đã có lỗi xảy ra. Vui lòng thử lại.");
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-white/10 bg-gray-900/50 p-5 backdrop-blur-xl">
      <Input label="Tên danh mục" value={name} onChange={(e) => setName(e.target.value)} required />
      <Input label="Slug (tự động)" value={autoSlug} readOnly />
      <Textarea label="Mô tả" value={description} onChange={(e) => setDescription(e.target.value)} />
      <div className="flex items-center gap-3">
        <Button type="submit" loading={isPending}>{initialValues?.id ? "Cập nhật" : "Tạo mới"}</Button>
        {message ? <p className="text-sm text-gray-300">{message}</p> : null}
      </div>
    </form>
  );
}

export default CategoryForm;
