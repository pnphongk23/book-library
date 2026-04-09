"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import FileUpload from "@/components/ui/FileUpload";
import CategoryMultiSelect from "@/components/ui/CategoryMultiSelect";
import { createBook, updateBook } from "@/server/actions/books.actions";

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface AuthorBookFormProps {
  initialValues?: {
    id?: string;
    title?: string;
    description?: string;
    coverImageUrl?: string;
    formatType?: "PDF" | "MARKDOWN" | "MIXED";
    premiumMode?: "FREE" | "PREMIUM";
    bookPriceCents?: number;
    categoryIds?: string[];
  };
  categories: Category[];
}

export default function AuthorBookForm({ initialValues = {}, categories }: AuthorBookFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState(initialValues.title ?? "");
  const [description, setDescription] = useState(initialValues.description ?? "");
  const [coverImageUrl, setCoverImageUrl] = useState(initialValues.coverImageUrl ?? "");
  const [formatType, setFormatType] = useState<"PDF" | "MARKDOWN" | "MIXED">(
    initialValues.formatType ?? "MARKDOWN",
  );
  const [premiumMode, setPremiumMode] = useState<"FREE" | "PREMIUM">(
    initialValues.premiumMode ?? "FREE",
  );
  const [bookPriceCents, setBookPriceCents] = useState<number>(
    initialValues.bookPriceCents ?? 0,
  );
  const [categoryIds, setCategoryIds] = useState<string[]>(initialValues.categoryIds ?? []);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  function validate(): boolean {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) {
      newErrors.title = "Tiêu đề là bắt buộc";
    }
    if (premiumMode === "PREMIUM" && (!bookPriceCents || bookPriceCents <= 0)) {
      newErrors.bookPriceCents = "Giá phải lớn hơn 0 với sách Premium";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitError("");
    setSuccessMessage("");

    const payload = {
      title: title.trim(),
      description: description.trim() || undefined,
      coverImageUrl: coverImageUrl || undefined,
      formatType,
      premiumMode,
      bookPriceCents: premiumMode === "PREMIUM" ? bookPriceCents : 0,
      categoryIds,
    };

    startTransition(async () => {
      let result;
      if (initialValues?.id) {
        result = await updateBook(initialValues.id, payload);
      } else {
        result = await createBook(payload);
      }

      if (!result.success) {
        setSubmitError(result.error ?? "Có lỗi xảy ra");
        return;
      }

      setSuccessMessage(initialValues?.id ? "Cập nhật sách thành công!" : "Tạo sách thành công!");
      router.push("/author/books");
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/10 bg-gray-900/50 p-6 backdrop-blur-xl"
    >
      <div className="space-y-4">
        {/* Title */}
        <Input
          label="Tiêu đề *"
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nhập tiêu đề sách..."
          error={errors.title}
          required
        />

        {/* Description */}
        <Textarea
          label="Mô tả"
          name="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Mô tả nội dung sách..."
          rows={4}
        />

        {/* Cover Image */}
        <div className="space-y-2">
          <span className="block text-sm font-medium text-gray-200">Ảnh bìa</span>
          <FileUpload
            bucket="covers"
            maxSizeMB={5}
            accept="image/jpeg,image/png,image/webp"
            preview
            currentUrl={coverImageUrl || undefined}
            label="Tải ảnh bìa lên"
            onUploadComplete={(url) => setCoverImageUrl(url)}
            onError={(err) => setErrors((prev) => ({ ...prev, coverImageUrl: err }))}
          />
          {errors.coverImageUrl && (
            <p className="text-sm text-red-400">{errors.coverImageUrl}</p>
          )}
        </div>

        {/* Format Type */}
        <Select
          label="Định dạng"
          name="formatType"
          value={formatType}
          onChange={(e) => setFormatType(e.target.value as "PDF" | "MARKDOWN" | "MIXED")}
        >
          <option value="MARKDOWN">Markdown</option>
          <option value="PDF">PDF</option>
          <option value="MIXED">Hỗn hợp (Mixed)</option>
        </Select>

        {/* Premium Mode */}
        <Select
          label="Chế độ truy cập"
          name="premiumMode"
          value={premiumMode}
          onChange={(e) => setPremiumMode(e.target.value as "FREE" | "PREMIUM")}
        >
          <option value="FREE">Miễn phí</option>
          <option value="PREMIUM">Premium</option>
        </Select>

        {/* Price — only shown for PREMIUM */}
        {premiumMode === "PREMIUM" && (
          <Input
            label="Giá (VNĐ) *"
            name="bookPriceCents"
            type="number"
            min={1}
            value={bookPriceCents || ""}
            onChange={(e) => setBookPriceCents(Number(e.target.value))}
            placeholder="Nhập giá tính bằng xu (cents)..."
            error={errors.bookPriceCents}
            required
          />
        )}

        {/* Categories */}
        <CategoryMultiSelect
          categories={categories}
          selectedIds={categoryIds}
          onChange={setCategoryIds}
        />

        {/* Error / Success feedback */}
        {submitError && <p className="rounded-xl bg-red-900/30 px-4 py-3 text-sm text-red-400">{submitError}</p>}
        {successMessage && (
          <p className="rounded-xl bg-green-900/30 px-4 py-3 text-sm text-green-400">{successMessage}</p>
        )}

        {/* Submit */}
        <Button type="submit" variant="primary" className="w-full" loading={isPending}>
          {initialValues?.id ? "Cập nhật sách" : "Tạo sách mới"}
        </Button>
      </div>
    </form>
  );
}
