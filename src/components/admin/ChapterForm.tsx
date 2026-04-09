"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createChapter, updateChapter } from "@/server/actions/chapters.actions";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import FileUpload from "@/components/ui/FileUpload";

type ChapterFormValues = {
  id?: string;
  title: string;
  chapterOrder: number;
  contentMarkdown?: string;
  pdfFileUrl?: string;
  isFreePreview: boolean;
};

type ChapterFormProps = {
  bookId: string;
  bookPremiumMode?: "FREE" | "PREMIUM";
  initialValues?: Partial<ChapterFormValues>;
  nextChapterOrder?: number;
};

type ContentType = "markdown" | "pdf";

export function ChapterForm({
  bookId,
  bookPremiumMode = "FREE",
  initialValues,
  nextChapterOrder = 1,
}: ChapterFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [chapterOrder, setChapterOrder] = useState(
    initialValues?.chapterOrder ?? nextChapterOrder,
  );
  const [contentMarkdown, setContentMarkdown] = useState(initialValues?.contentMarkdown ?? "");
  const [pdfFileUrl, setPdfFileUrl] = useState(initialValues?.pdfFileUrl ?? "");
  const [isFreePreview, setIsFreePreview] = useState(initialValues?.isFreePreview ?? false);
  const [contentType, setContentType] = useState<ContentType>(
    initialValues?.pdfFileUrl ? "pdf" : "markdown",
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!title.trim()) {
      setError("Vui lòng nhập tiêu đề chương");
      return;
    }

    const payload = {
      title: title.trim(),
      chapterOrder: Number(chapterOrder),
      contentMarkdown: contentMarkdown || undefined,
      pdfFileUrl: pdfFileUrl || undefined,
      isFreePreview,
    };

    startTransition(async () => {
      try {
        if (initialValues?.id) {
          const result = await updateChapter(initialValues.id, payload);
          if (result.success) {
            setMessage("Cập nhật chương thành công.");
          } else {
            setError(result.error ?? "Lỗi");
          }
        } else {
          const result = await createChapter(bookId, payload);
          if (result.success) {
            setMessage("Tạo chương mới thành công.");
            router.push(`/admin/books/${bookId}/chapters`);
          } else {
            setError(result.error ?? "Lỗi");
          }
        }
      } catch {
        setError("Đã có lỗi xảy ra. Vui lòng thử lại.");
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-white/10 bg-gray-900/50 p-6 backdrop-blur-xl">
      <Input
        label="Tiêu đề chương *"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Nhập tiêu đề chương..."
        required
      />

      <Input
        label="Thứ tự chương"
        type="number"
        min={1}
        value={chapterOrder}
        onChange={(e) => setChapterOrder(Number(e.target.value || 1))}
      />

      {/* Content Type Toggle */}
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-300">Loại nội dung</label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setContentType("markdown")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              contentType === "markdown"
                ? "bg-violet-600 text-white"
                : "bg-gray-800 text-gray-300 hover:bg-gray-700"
            }`}
          >
            Markdown
          </button>
          <button
            type="button"
            onClick={() => setContentType("pdf")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              contentType === "pdf"
                ? "bg-violet-600 text-white"
                : "bg-gray-800 text-gray-300 hover:bg-gray-700"
            }`}
          >
            PDF
          </button>
        </div>
      </div>

      {contentType === "markdown" ? (
        <Textarea
          label="Nội dung Markdown"
          value={contentMarkdown}
          onChange={(e) => setContentMarkdown(e.target.value)}
          placeholder="Nhập nội dung markdown..."
          rows={12}
        />
      ) : (
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-300">Tệp PDF</label>
          <FileUpload
            bucket="chapters"
            maxSizeMB={50}
            accept="application/pdf"
            label="Tải PDF lên"
            currentUrl={pdfFileUrl || undefined}
            onUploadComplete={(url) => setPdfFileUrl(url)}
            onError={(err) => setError(err)}
          />
          {pdfFileUrl && (
            <p className="mt-1 truncate text-xs text-gray-500">{pdfFileUrl}</p>
          )}
        </div>
      )}

      {/* Free Preview — only for PREMIUM books */}
      {bookPremiumMode === "PREMIUM" && (
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={isFreePreview}
            onChange={(e) => setIsFreePreview(e.target.checked)}
            className="h-4 w-4 rounded border-white/20 bg-gray-800 text-violet-600 accent-violet-600"
          />
          <span className="text-sm font-medium text-gray-300">Chương xem trước miễn phí</span>
        </label>
      )}

      {error && (
        <p className="rounded-lg bg-red-900/30 border border-red-700/50 px-3 py-2 text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" loading={isPending}>
          {initialValues?.id ? "Cập nhật chương" : "Tạo chương"}
        </Button>
        {message && <p className="text-sm text-green-400">{message}</p>}
      </div>
    </form>
  );
}

export default ChapterForm;
