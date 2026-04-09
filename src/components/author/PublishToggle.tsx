"use client";

import { useState, useTransition } from "react";
import Button from "@/components/ui/Button";
import { togglePublishBook } from "@/server/actions/books.actions";

interface PublishToggleProps {
  bookId: string;
  isPublished: boolean;
}

export default function PublishToggle({ bookId, isPublished: initialIsPublished }: PublishToggleProps) {
  const [isPending, startTransition] = useTransition();
  const [isPublished, setIsPublished] = useState(initialIsPublished);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  function handleToggle() {
    setError("");
    setSuccessMessage("");

    startTransition(async () => {
      const result = await togglePublishBook(bookId);

      if (!result.success) {
        setError(result.error ?? "Có lỗi xảy ra");
        return;
      }

      const newState = result.data?.is_published ?? !isPublished;
      setIsPublished(newState);
      setSuccessMessage(newState ? "Đã xuất bản thành công!" : "Đã hủy xuất bản thành công!");
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant={isPublished ? "secondary" : "primary"}
        onClick={handleToggle}
        loading={isPending}
      >
        {isPublished ? "Hủy xuất bản" : "Xuất bản"}
      </Button>

      {error && (
        <p className="rounded-xl bg-red-900/30 px-3 py-2 text-sm text-red-400">{error}</p>
      )}
      {successMessage && (
        <p className="rounded-xl bg-green-900/30 px-3 py-2 text-sm text-green-400">
          {successMessage}
        </p>
      )}
    </div>
  );
}
