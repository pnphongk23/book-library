"use client";

import { useTransition } from "react";
import AsyncButton from "@/components/ui/AsyncButton";
import { saveReadingProgress } from "@/server/actions/reading-progress.actions";

type SaveProgressButtonProps = {
  bookId: string;
  chapterId: string;
  defaultPercent: number;
};

export default function SaveProgressButton({
  bookId,
  chapterId,
  defaultPercent,
}: SaveProgressButtonProps) {
  const [isPending, startTransition] = useTransition();

  const onSave = () => {
    startTransition(async () => {
      await saveReadingProgress({
        bookId,
        chapterId,
        percent: defaultPercent,
      });
    });
  };

  return (
    <AsyncButton
      idleLabel="Lưu tiến độ"
      pendingLabel="Đang lưu tiến độ..."
      variant="secondary"
      onClick={onSave}
      isPending={isPending}
    />
  );
}
