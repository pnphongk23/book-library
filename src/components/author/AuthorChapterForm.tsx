"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import FileUpload from "@/components/ui/FileUpload";
import { createChapter, updateChapter } from "@/server/actions/chapters.actions";

interface AuthorChapterFormProps {
  bookId: string;
  bookPremiumMode: "FREE" | "PREMIUM";
  initialValues?: {
    id?: string;
    title?: string;
    chapterOrder?: number;
    contentMarkdown?: string;
    pdfFileUrl?: string;
    isFreePreview?: boolean;
  };
  nextChapterOrder: number;
}

type ContentType = "markdown" | "pdf";

export default function AuthorChapterForm({
  bookId,
  bookPremiumMode,
  initialValues,
  nextChapterOrder,
}: AuthorChapterFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  // Form field state
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [chapterOrder, setChapterOrder] = useState<number>(
    initialValues?.chapterOrder ?? nextChapterOrder,
  );
  const [contentMarkdown, setContentMarkdown] = useState(
    initialValues?.contentMarkdown ?? "",
  );
  const [pdfFileUrl, setPdfFileUrl] = useState(initialValues?.pdfFileUrl ?? "");
  const [isFreePreview, setIsFreePreview] = useState(
    initialValues?.isFreePreview ?? false,
  );

  // Content type: initialize based on whether pdfFileUrl is present
  const [contentType, setContentType] = useState<ContentType>(
    initialValues?.pdfFileUrl ? "pdf" : "markdown",
  );

  const isEditing = Boolean(initialValues?.id);

  function handleContentTypeSwitch(type: ContentType) {
    // Keep both values when switching — do not clear
    setContentType(type);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Vui lòng nhập tiêu đề chương");
      return;
    }

    const payload = {
      title: title.trim(),
      chapterOrder,
      contentMarkdown: contentMarkdown || undefined,
      pdfFileUrl: pdfFileUrl || undefined,
      isFreePreview,
    };

    startTransition(async () => {
      let result;

      if (isEditing && initialValues?.id) {
        result = await updateChapter(initialValues.id, payload);
      } else {
        result = await createChapter(bookId, payload);
      }

      if (!result.success) {
        setError(result.error ?? "Có lỗi xảy ra");
        return;
      }

      router.push(`/author/books/${bookId}/chapters`);
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/10 bg-gray-900/50 p-6 backdrop-blur-xl"
    >
      <div className="space-y-4">
        {/* Title */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-300">
            Tiêu đề chương <span className="text-red-400">*</span>
          </label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nhập tiêu đề chương..."
            required
          />
        </div>

        {/* Chapter Order */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-300">
            Thứ tự chương
          </label>
          <Input
            type="number"
            value={chapterOrder}
            onChange={(e) => setChapterOrder(Number(e.target.value))}
            min={1}
            placeholder="1"
          />
        </div>

        {/* Content Type Toggle */}
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-300">
            Loại nội dung
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleContentTypeSwitch("markdown")}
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
              onClick={() => handleContentTypeSwitch("pdf")}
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

        {/* Content Area */}
        {contentType === "markdown" ? (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-300">
              Nội dung Markdown
            </label>
            <Textarea
              value={contentMarkdown}
              onChange={(e) => setContentMarkdown(e.target.value)}
              placeholder="Nhập nội dung markdown..."
              className="min-h-64"
              rows={12}
            />
          </div>
        ) : (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-300">
              Tệp PDF
            </label>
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
          <div>
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={isFreePreview}
                onChange={(e) => setIsFreePreview(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-gray-800 text-violet-600 accent-violet-600"
              />
              <span className="text-sm font-medium text-gray-300">
                Xem trước miễn phí
              </span>
            </label>
            {isFreePreview && (
              <p className="mt-1.5 rounded-lg bg-violet-900/30 px-3 py-2 text-sm text-violet-300 border border-violet-500/20">
                Chương này sẽ là miễn phí cho độc giả xem trước
              </p>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <p className="rounded-lg bg-red-900/30 border border-red-700/50 px-3 py-2 text-sm text-red-400">
            {error}
          </p>
        )}

        {/* Submit */}
        <Button
          type="submit"
          variant="primary"
          className="w-full"
          loading={isPending}
          disabled={isPending}
        >
          {isPending
            ? isEditing
              ? "Đang cập nhật..."
              : "Đang tạo..."
            : isEditing
              ? "Lưu thay đổi"
              : "Tạo chương"}
        </Button>
      </div>
    </form>
  );
}
