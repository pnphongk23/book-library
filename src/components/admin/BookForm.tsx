"use client";

import { useMemo, useState, useTransition } from "react";
import { createBook, updateBook } from "@/server/actions/books.actions";
import { slugify } from "@/lib/utils";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";

type FormatType = "MARKDOWN" | "PDF" | "MIXED";
type PremiumMode = "FREE" | "BOOK_PREMIUM" | "CHAPTER_PREMIUM";

type BookFormValues = {
  id?: string;
  authorId?: string;
  title: string;
  slug: string;
  description?: string;
  formatType: FormatType;
  premiumMode: PremiumMode;
  bookPriceCents?: number;
  coverImageUrl?: string;
  isPublished?: boolean;
  isPremium?: boolean;
};

type BookFormProps = {
  initialValues?: Partial<BookFormValues>;
};

export function BookForm({ initialValues }: BookFormProps) {
  const [isPending, startTransition] = useTransition();
  const [authorId, setAuthorId] = useState(initialValues?.authorId ?? "");
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [slug, setSlug] = useState(initialValues?.slug ?? "");
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const [formatType, setFormatType] = useState<FormatType>(initialValues?.formatType ?? "MARKDOWN");
  const [premiumMode, setPremiumMode] = useState<PremiumMode>(initialValues?.premiumMode ?? "FREE");
  const [bookPriceCents, setBookPriceCents] = useState<number>(initialValues?.bookPriceCents ?? 0);
  const [coverImageUrl, setCoverImageUrl] = useState(initialValues?.coverImageUrl ?? "");
  const [message, setMessage] = useState<string>("");

  const autoSlug = useMemo(() => slugify(title), [title]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");

    startTransition(async () => {
      try {
        const isPremium = premiumMode !== "FREE";
        const commonPayload = {
          title,
          slug: slug || autoSlug,
          description,
          formatType,
          premiumMode,
          isPremium,
          bookPriceCents: isPremium ? Number(bookPriceCents || 0) : undefined,
          coverImageUrl: coverImageUrl || undefined,
        };

        if (initialValues?.id) {
          const result = await updateBook(initialValues.id, {
            ...commonPayload,
            isPublished: initialValues.isPublished,
          });
          setMessage(result.success ? "Cập nhật sách thành công." : result.error);
        } else {
          const result = await createBook({
            authorId,
            ...commonPayload,
            isPublished: false,
          });
          setMessage(result.success ? "Tạo sách mới thành công." : result.error);
        }
      } catch {
        setMessage("Đã có lỗi xảy ra. Vui lòng thử lại.");
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-white/10 bg-gray-900/50 p-6 backdrop-blur-xl">
      {!initialValues?.id ? (
        <Input label="Author ID" value={authorId} onChange={(e) => setAuthorId(e.target.value)} required />
      ) : null}

      <Input label="Tiêu đề" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <Input label="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder={autoSlug || "tu-dong-tu-tieu-de"} required />
      <Textarea label="Mô tả" value={description} onChange={(e) => setDescription(e.target.value)} />

      <div className="grid gap-4 md:grid-cols-2">
        <Select label="Định dạng" value={formatType} onChange={(e) => setFormatType(e.target.value as FormatType)}>
          <option value="MARKDOWN">Markdown</option>
          <option value="PDF">PDF</option>
          <option value="MIXED">Mixed</option>
        </Select>

        <Select label="Chế độ premium" value={premiumMode} onChange={(e) => setPremiumMode(e.target.value as PremiumMode)}>
          <option value="FREE">Miễn phí</option>
          <option value="BOOK_PREMIUM">Premium theo sách</option>
          <option value="CHAPTER_PREMIUM">Premium theo chương</option>
        </Select>
      </div>

      {premiumMode !== "FREE" ? (
        <Input
          label="Giá (VNĐ, đơn vị cents)"
          type="number"
          min={0}
          value={bookPriceCents}
          onChange={(e) => setBookPriceCents(Number(e.target.value || 0))}
        />
      ) : null}

      <Input
        label="URL ảnh bìa"
        value={coverImageUrl}
        onChange={(e) => setCoverImageUrl(e.target.value)}
        placeholder="https://..."
      />

      <div className="flex items-center gap-3">
        <Button type="submit" loading={isPending}>
          {initialValues?.id ? "Cập nhật sách" : "Tạo sách"}
        </Button>
        {message ? <p className="text-sm text-gray-300">{message}</p> : null}
      </div>
    </form>
  );
}

export default BookForm;
