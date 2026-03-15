"use client";

import { useMemo, useState, useTransition } from "react";
import { createChapter, updateChapter } from "@/server/actions/chapters.actions";
import { slugify } from "@/lib/utils";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";

type ChapterFormValues = {
  id?: string;
  title: string;
  slug: string;
  chapterOrder: number;
  contentMarkdown?: string;
  pdfFileUrl?: string;
  isFreePreview: boolean;
  isPremium: boolean;
};

type ChapterFormProps = {
  bookId: string;
  initialValues?: Partial<ChapterFormValues>;
};

export function ChapterForm({ bookId, initialValues }: ChapterFormProps) {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [slug, setSlug] = useState(initialValues?.slug ?? "");
  const [chapterOrder, setChapterOrder] = useState(initialValues?.chapterOrder ?? 1);
  const [contentMarkdown, setContentMarkdown] = useState(initialValues?.contentMarkdown ?? "");
  const [pdfFileUrl, setPdfFileUrl] = useState(initialValues?.pdfFileUrl ?? "");
  const [isFreePreview, setIsFreePreview] = useState(initialValues?.isFreePreview ?? false);
  const [isPremium, setIsPremium] = useState(initialValues?.isPremium ?? false);
  const [message, setMessage] = useState("");

  const autoSlug = useMemo(() => slugify(title), [title]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");

    const payload = {
      title,
      slug: slug || autoSlug,
      chapterOrder: Number(chapterOrder),
      contentMarkdown: contentMarkdown || undefined,
      pdfFileUrl: pdfFileUrl || undefined,
      isFreePreview,
      isPremium,
      isPublished: true,
    };

    startTransition(async () => {
      try {
        if (initialValues?.id) {
          const result = await updateChapter(initialValues.id, payload);
          setMessage(result.success ? "Cập nhật chương thành công." : result.error);
        } else {
          const result = await createChapter(bookId, payload);
          setMessage(result.success ? "Tạo chương mới thành công." : result.error);
        }
      } catch {
        setMessage("Đã có lỗi xảy ra. Vui lòng thử lại.");
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-white/10 bg-gray-900/50 p-6 backdrop-blur-xl">
      <Input label="Tiêu đề chương" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <Input label="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder={autoSlug || "tu-dong-tu-tieu-de"} required />
      <Input label="Thứ tự chương" type="number" min={1} value={chapterOrder} onChange={(e) => setChapterOrder(Number(e.target.value || 1))} required />

      <Textarea
        label="Nội dung Markdown"
        value={contentMarkdown}
        onChange={(e) => setContentMarkdown(e.target.value)}
        placeholder="Nhập nội dung markdown..."
      />

      <Input
        label="URL file PDF"
        value={pdfFileUrl}
        onChange={(e) => setPdfFileUrl(e.target.value)}
        placeholder="https://..."
      />

      <div className="flex flex-wrap gap-4 text-sm text-gray-300">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={isFreePreview} onChange={(e) => setIsFreePreview(e.target.checked)} />
          Chương xem trước miễn phí
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={isPremium} onChange={(e) => setIsPremium(e.target.checked)} />
          Chương premium
        </label>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" loading={isPending}>
          {initialValues?.id ? "Cập nhật chương" : "Tạo chương"}
        </Button>
        {message ? <p className="text-sm text-gray-300">{message}</p> : null}
      </div>
    </form>
  );
}

export default ChapterForm;
