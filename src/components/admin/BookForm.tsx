"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createBook, updateBook } from "@/server/actions/books.actions";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import FileUpload from "@/components/ui/FileUpload";
import CategoryMultiSelect from "@/components/ui/CategoryMultiSelect";

type FormatType = "MARKDOWN" | "PDF" | "MIXED";
type PremiumMode = "FREE" | "PREMIUM";

interface Category {
  id: string;
  name: string;
  slug: string;
}

type BookFormValues = {
  id?: string;
  title: string;
  description?: string;
  formatType: FormatType;
  premiumMode: PremiumMode;
  bookPriceCents?: number;
  coverImageUrl?: string;
  isPublished?: boolean;
  categoryIds?: string[];
};

type BookFormProps = {
  initialValues?: Partial<BookFormValues>;
  categories?: Category[];
};

export function BookForm({ initialValues, categories = [] }: BookFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const [formatType, setFormatType] = useState<FormatType>(initialValues?.formatType ?? "MARKDOWN");
  const [premiumMode, setPremiumMode] = useState<PremiumMode>(initialValues?.premiumMode ?? "FREE");
  const [bookPriceCents, setBookPriceCents] = useState<number>(initialValues?.bookPriceCents ?? 0);
  const [coverImageUrl, setCoverImageUrl] = useState(initialValues?.coverImageUrl ?? "");
  const [categoryIds, setCategoryIds] = useState<string[]>(initialValues?.categoryIds ?? []);
  const [message, setMessage] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");

    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = "Tiêu đề là bắt buộc";
    if (premiumMode === "PREMIUM" && (!bookPriceCents || bookPriceCents <= 0)) {
      newErrors.bookPriceCents = "Giá phải lớn hơn 0 với sách Premium";
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const payload = {
      title: title.trim(),
      description: description.trim() || undefined,
      formatType,
      premiumMode,
      bookPriceCents: premiumMode === "PREMIUM" ? bookPriceCents : 0,
      coverImageUrl: coverImageUrl || undefined,
      categoryIds,
    };

    startTransition(async () => {
      try {
        if (initialValues?.id) {
          const result = await updateBook(initialValues.id, payload);
          setMessage(result.success ? "Cập nhật sách thành công." : (result.error ?? "Lỗi"));
        } else {
          const result = await createBook(payload);
          if (result.success) {
            setMessage("Tạo sách mới thành công.");
            router.push("/admin/books");
          } else {
            setMessage(result.error ?? "Lỗi");
          }
        }
      } catch {
        setMessage("Đã có lỗi xảy ra. Vui lòng thử lại.");
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-white/10 bg-gray-900/50 p-6 backdrop-blur-xl">
      <Input
        label="Tiêu đề *"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Nhập tiêu đề sách..."
        error={errors.title}
        required
      />

      <Textarea
        label="Mô tả"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Mô tả nội dung sách..."
        rows={4}
      />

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

      <div className="grid gap-4 md:grid-cols-2">
        <Select label="Định dạng" value={formatType} onChange={(e) => setFormatType(e.target.value as FormatType)}>
          <option value="MARKDOWN">Markdown</option>
          <option value="PDF">PDF</option>
          <option value="MIXED">Mixed</option>
        </Select>

        <Select label="Chế độ truy cập" value={premiumMode} onChange={(e) => setPremiumMode(e.target.value as PremiumMode)}>
          <option value="FREE">Miễn phí</option>
          <option value="PREMIUM">Premium</option>
        </Select>
      </div>

      {premiumMode === "PREMIUM" && (
        <Input
          label="Giá (VNĐ) *"
          type="number"
          min={1}
          value={bookPriceCents || ""}
          onChange={(e) => setBookPriceCents(Number(e.target.value))}
          placeholder="Nhập giá..."
          error={errors.bookPriceCents}
          required
        />
      )}

      <CategoryMultiSelect
        categories={categories}
        selectedIds={categoryIds}
        onChange={setCategoryIds}
      />

      <div className="flex items-center gap-3">
        <Button type="submit" loading={isPending}>
          {initialValues?.id ? "Cập nhật sách" : "Tạo sách"}
        </Button>
        {message && <p className="text-sm text-gray-300">{message}</p>}
      </div>
    </form>
  );
}

export default BookForm;
