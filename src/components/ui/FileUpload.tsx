"use client";

import { useState, useRef, useCallback } from "react";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import ProgressBar from "./ProgressBar";

interface FileUploadProps {
  bucket: "covers" | "chapters" | "avatars";
  maxSizeMB: number;
  accept: string;
  onUploadComplete: (url: string) => void;
  onError?: (error: string) => void;
  preview?: boolean;
  currentUrl?: string;
  label?: string;
}

type UploadState = "idle" | "uploading" | "success" | "error";

export default function FileUpload({
  bucket,
  maxSizeMB,
  accept,
  onUploadComplete,
  onError,
  preview = false,
  currentUrl,
  label = "Tải tệp lên",
}: FileUploadProps) {
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showCurrent, setShowCurrent] = useState(!!currentUrl);
  const inputRef = useRef<HTMLInputElement>(null);

  const resetState = useCallback(() => {
    setUploadState("idle");
    setProgress(0);
    setErrorMessage(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  const handleUpload = useCallback(
    async (file: File) => {
      // Client-side size check
      if (file.size > maxSizeMB * 1024 * 1024) {
        const errMsg = `Kích thước tệp vượt quá giới hạn ${maxSizeMB}MB`;
        setErrorMessage(errMsg);
        setUploadState("error");
        onError?.(errMsg);
        return;
      }

      setUploadState("uploading");
      setProgress(30);
      setErrorMessage(null);

      try {
        const supabase = createSupabaseBrowser();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          throw new Error("Vui lòng đăng nhập để tải tệp");
        }

        // Simulate progress before actual upload
        const progressTimer = setTimeout(() => {
          setProgress(70);
        }, 500);

        const ext = file.name.includes(".")
          ? file.name.split(".").pop()?.toLowerCase() ?? "bin"
          : "bin";
        const hash = crypto.randomUUID().slice(0, 8);
        const timestamp = Date.now();
        const uploadPath = `${bucket}/${user.id}/${timestamp}-${hash}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(uploadPath, file, { upsert: false });

        clearTimeout(progressTimer);

        if (uploadError) {
          throw new Error(uploadError.message);
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from(bucket).getPublicUrl(uploadPath);

        setProgress(100);
        setUploadState("success");

        if (preview && file.type.startsWith("image/")) {
          setPreviewUrl(publicUrl);
        }

        setShowCurrent(false);
        onUploadComplete(publicUrl);
      } catch (err) {
        const errMsg =
          err instanceof Error ? err.message : "Tải tệp lên thất bại";
        setErrorMessage(errMsg);
        setUploadState("error");
        onError?.(errMsg);
      }
    },
    [bucket, maxSizeMB, preview, onUploadComplete, onError],
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      handleUpload(file);
    },
    [handleUpload],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const file = e.dataTransfer.files?.[0];
      if (!file) return;
      handleUpload(file);
    },
    [handleUpload],
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  }, []);

  const triggerInput = useCallback(() => {
    inputRef.current?.click();
  }, []);

  return (
    <div className="flex flex-col gap-3">
      {/* Current file display */}
      {showCurrent && currentUrl && uploadState === "idle" && (
        <div className="flex items-center gap-3 rounded-lg bg-gray-800 p-3">
          {currentUrl.match(/\.(jpe?g|png|webp|gif)$/i) ? (
            <img
              src={currentUrl}
              alt="Tệp hiện tại"
              className="h-16 w-16 rounded-md object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-md bg-gray-700 text-gray-400">
              <FileIcon />
            </div>
          )}
          <div className="flex flex-1 flex-col gap-1">
            <span className="text-sm text-gray-300">Tệp hiện tại</span>
            <button
              type="button"
              onClick={triggerInput}
              className="w-fit text-sm text-violet-400 hover:text-violet-300 transition-colors"
            >
              Thay đổi
            </button>
          </div>
        </div>
      )}

      {/* Drop zone — hidden when uploading/success with preview */}
      {!(uploadState === "success" && preview && previewUrl) &&
        uploadState !== "uploading" && (
          <div
            role="button"
            tabIndex={0}
            onClick={triggerInput}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") triggerInput();
            }}
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-700 bg-gray-900 p-6 transition-colors hover:border-violet-500 hover:bg-gray-800"
          >
            <UploadIcon className="h-8 w-8 text-gray-500" />
            <p className="text-sm font-medium text-gray-300">{label}</p>
            <p className="text-xs text-gray-500">
              Kéo thả hoặc nhấp để chọn · Tối đa {maxSizeMB}MB
            </p>
          </div>
        )}

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleFileChange}
        aria-label={label}
      />

      {/* Upload progress */}
      {uploadState === "uploading" && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">Đang tải lên…</span>
            <span className="text-sm text-gray-400">{progress}%</span>
          </div>
          <ProgressBar percent={progress} />
        </div>
      )}

      {/* Success + image preview */}
      {uploadState === "success" && preview && previewUrl && (
        <div className="flex flex-col gap-2">
          <div className="relative w-full overflow-hidden rounded-lg">
            <img
              src={previewUrl}
              alt="Xem trước"
              className="max-h-48 w-full object-contain bg-gray-800"
            />
          </div>
          <button
            type="button"
            onClick={triggerInput}
            className="text-sm text-violet-400 hover:text-violet-300 transition-colors text-left"
          >
            Thay đổi
          </button>
        </div>
      )}

      {/* Error state */}
      {uploadState === "error" && errorMessage && (
        <div className="flex items-center justify-between rounded-lg bg-red-900/30 border border-red-700/50 px-4 py-3">
          <p className="text-sm text-red-400">{errorMessage}</p>
          <button
            type="button"
            onClick={resetState}
            className="ml-3 shrink-0 rounded-md bg-red-800/40 px-3 py-1 text-sm text-red-300 hover:bg-red-700/40 transition-colors"
          >
            Thử lại
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Inline icons (no external dep) ────────────────────────────────────────

function UploadIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
      />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-7 w-7"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
      />
    </svg>
  );
}
