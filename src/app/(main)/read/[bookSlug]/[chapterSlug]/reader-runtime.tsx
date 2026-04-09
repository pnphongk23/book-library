"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Card from "@/components/ui/Card";
import ReaderTopBar from "@/components/reader/ReaderTopBar";
import MarkdownRenderer from "@/components/reader/MarkdownRenderer";
import ChapterNavigation from "@/components/reader/ChapterNavigation";
import { Loader2 } from "lucide-react";

const PdfReader = dynamic(() => import("@/components/reader/PdfReader"), {
  ssr: false,
  loading: () => (
    <Card className="flex items-center justify-center gap-2 p-12 text-gray-300">
      <Loader2 className="h-6 w-6 animate-spin" />
      <span>Đang tải trình đọc PDF...</span>
    </Card>
  ),
});
import { saveReadingProgress } from "@/server/actions/reading-progress.actions";
import type { AdjacentChapter } from "@/server/actions/chapters.actions";

type ReaderRuntimeProps = {
  chapterTitle: string;
  bookTitle: string;
  bookSlug: string;
  bookId: string;
  chapterId: string;
  contentMarkdown: string | null;
  pdfFileUrl: string | null;
  initialPercent: number;
  isLoggedIn: boolean;
  prevChapter: AdjacentChapter | null;
  nextChapter: AdjacentChapter | null;
};

const AUTO_SAVE_INTERVAL_MS = 12000;
const AUTO_SAVE_DEBOUNCE_MS = 1200;
const MIN_DELTA_TO_SAVE = 2;
const PDF_ACTIVE_WINDOW_MS = 15000;
const PDF_INCREMENT_STEP = 1;

export default function ReaderRuntime({
  chapterTitle,
  bookTitle,
  bookSlug,
  bookId,
  chapterId,
  contentMarkdown,
  pdfFileUrl,
  initialPercent,
  isLoggedIn,
  prevChapter,
  nextChapter,
}: ReaderRuntimeProps) {
  const [progressPercent, setProgressPercent] = useState(initialPercent);

  const lastSavedPercentRef = useRef(initialPercent);
  const progressPercentRef = useRef(initialPercent);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActiveAtRef = useRef(0);
  const pdfPercentRef = useRef(initialPercent);
  const hasUserInteractedRef = useRef(false);
  const hasInitializedScrollRef = useRef(false);
  const markdownStartPercentRef = useRef(initialPercent);

  const readerMode = useMemo<"pdf" | "markdown" | "empty">(() => {
    if (pdfFileUrl) return "pdf";
    if (contentMarkdown) return "markdown";
    return "empty";
  }, [contentMarkdown, pdfFileUrl]);

  const flushSave = useCallback(
    async (percent: number, force = false) => {
      if (!isLoggedIn) return;

      const safePercent = Math.max(0, Math.min(100, Math.round(percent)));
      const delta = Math.abs(safePercent - lastSavedPercentRef.current);
      if (!force && delta < MIN_DELTA_TO_SAVE) return;

      const result = await saveReadingProgress(
        {
          bookId,
          chapterId,
          percent: safePercent,
        },
        { skipRevalidate: !force },
      );

      if (result.success) {
        lastSavedPercentRef.current = Math.max(lastSavedPercentRef.current, safePercent);
      }
    },
    [bookId, chapterId, isLoggedIn],
  );

  const scheduleSave = useCallback(
    (nextPercent: number) => {
      if (!isLoggedIn) return;

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      saveTimeoutRef.current = setTimeout(() => {
        void flushSave(nextPercent);
      }, AUTO_SAVE_DEBOUNCE_MS);
    },
    [flushSave, isLoggedIn],
  );

  useEffect(() => {
    progressPercentRef.current = progressPercent;
  }, [progressPercent]);

  useEffect(() => {
    progressPercentRef.current = initialPercent;
    lastSavedPercentRef.current = initialPercent;
    pdfPercentRef.current = initialPercent;
    markdownStartPercentRef.current = initialPercent;
    hasInitializedScrollRef.current = false;
    hasUserInteractedRef.current = false;
  }, [chapterId, initialPercent]);

  useEffect(() => {
    if (!isLoggedIn) return;
    lastActiveAtRef.current = Date.now();
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) return;

    const markActive = () => {
      lastActiveAtRef.current = Date.now();
      hasUserInteractedRef.current = true;
    };

    window.addEventListener("pointerdown", markActive, { passive: true });
    window.addEventListener("keydown", markActive);
    window.addEventListener("wheel", markActive, { passive: true });
    window.addEventListener("touchstart", markActive, { passive: true });
    window.addEventListener("focus", markActive);

    return () => {
      window.removeEventListener("pointerdown", markActive);
      window.removeEventListener("keydown", markActive);
      window.removeEventListener("wheel", markActive);
      window.removeEventListener("touchstart", markActive);
      window.removeEventListener("focus", markActive);
    };
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) return;

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        void flushSave(progressPercentRef.current, true);
      }
    };

    const onBeforeUnload = () => {
      void flushSave(progressPercentRef.current, true);
    };

    window.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      window.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [flushSave, isLoggedIn]);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (isLoggedIn) {
        void flushSave(progressPercentRef.current, true);
      }
    };
  }, [chapterId, flushSave, isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn || readerMode !== "pdf") return;

    const timer = setInterval(() => {
      if (!hasUserInteractedRef.current) return;
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastActiveAtRef.current > PDF_ACTIVE_WINDOW_MS) return;

      const next = Math.min(100, pdfPercentRef.current + PDF_INCREMENT_STEP);
      if (next <= pdfPercentRef.current) return;

      pdfPercentRef.current = next;
      setProgressPercent(next);
      scheduleSave(next);
    }, AUTO_SAVE_INTERVAL_MS);

    return () => {
      clearInterval(timer);
    };
  }, [isLoggedIn, readerMode, scheduleSave]);

  useEffect(() => {
    if (!isLoggedIn || readerMode !== "markdown") return;

    const onScroll = () => {
      const scrollTop = window.scrollY;
      const scrollHeight = document.documentElement.scrollHeight;
      const clientHeight = window.innerHeight;
      const maxScrollable = Math.max(1, scrollHeight - clientHeight);
      const scrolledPercent = Math.max(0, Math.min(100, Math.round((scrollTop / maxScrollable) * 100)));
      const next = Math.max(markdownStartPercentRef.current, scrolledPercent);

      if (!hasInitializedScrollRef.current) {
        hasInitializedScrollRef.current = true;
        if (next !== markdownStartPercentRef.current) {
          setProgressPercent(next);
          scheduleSave(next);
        }
        return;
      }

      setProgressPercent(next);
      scheduleSave(next);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, [isLoggedIn, readerMode, scheduleSave]);

  return (
    <div className="space-y-6">
      <ReaderTopBar
        chapterTitle={chapterTitle}
        bookTitle={bookTitle}
        bookSlug={bookSlug}
        progressPercent={progressPercent}
      />

      {readerMode === "pdf" && pdfFileUrl ? (
        <PdfReader url={pdfFileUrl} title={chapterTitle} />
      ) : readerMode === "markdown" && contentMarkdown ? (
        <Card className="p-6">
          <MarkdownRenderer content={contentMarkdown} />
        </Card>
      ) : (
        <Card className="p-6 text-gray-300">Nội dung chương đang được cập nhật.</Card>
      )}

      <ChapterNavigation
        bookSlug={bookSlug}
        prev={prevChapter}
        next={nextChapter}
      />
    </div>
  );
}
