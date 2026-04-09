"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Loader2,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

type PdfReaderProps = {
  url: string;
  title?: string;
};

const MIN_SCALE = 0.5;
const MAX_SCALE = 2.0;
const SCALE_STEP = 0.25;
const DEFAULT_SCALE = 1.0;

export function PdfReader({ url, title = "Tài liệu PDF" }: PdfReaderProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(DEFAULT_SCALE);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [containerWidth, setContainerWidth] = useState(800);
  const containerRef = useRef<HTMLDivElement>(null);

  const onLoadSuccess = useCallback(({ numPages: total }: { numPages: number }) => {
    setNumPages(total);
    setIsLoading(false);
    setLoadError(null);
  }, []);

  const onLoadError = useCallback(() => {
    setLoadError("Không thể tải file PDF. Vui lòng thử lại sau.");
    setIsLoading(false);
  }, []);

  const goToPrevPage = () => setPageNumber((p) => Math.max(1, p - 1));
  const goToNextPage = () => setPageNumber((p) => Math.min(numPages, p + 1));
  const zoomIn = () => setScale((s) => Math.min(MAX_SCALE, s + SCALE_STEP));
  const zoomOut = () => setScale((s) => Math.max(MIN_SCALE, s - SCALE_STEP));

  const retry = () => {
    setLoadError(null);
    setIsLoading(true);
    setPageNumber(1);
    setNumPages(0);
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setContainerWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pageWidth = Math.floor(containerWidth * scale * 0.95);

  if (loadError) {
    return (
      <Card className="flex flex-col items-center justify-center gap-4 p-12 text-center">
        <AlertTriangle className="h-12 w-12 text-amber-400" />
        <p className="text-lg font-medium text-gray-100">{loadError}</p>
        <Button onClick={retry} variant="secondary" icon={<RotateCcw className="h-4 w-4" />}>
          Thử lại
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <Card className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            onClick={goToPrevPage}
            disabled={pageNumber <= 1}
            aria-label="Trang trước"
            className="rounded-lg border border-white/10 p-2 text-gray-200 transition hover:border-violet-400/50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[80px] text-center text-sm text-gray-300">
            {isLoading ? "..." : `${pageNumber} / ${numPages}`}
          </span>
          <button
            onClick={goToNextPage}
            disabled={pageNumber >= numPages}
            aria-label="Trang sau"
            className="rounded-lg border border-white/10 p-2 text-gray-200 transition hover:border-violet-400/50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={zoomOut}
            disabled={scale <= MIN_SCALE}
            aria-label="Thu nhỏ"
            className="rounded-lg border border-white/10 p-2 text-gray-200 transition hover:border-violet-400/50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[48px] text-center text-sm text-gray-300">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={zoomIn}
            disabled={scale >= MAX_SCALE}
            aria-label="Phóng to"
            className="rounded-lg border border-white/10 p-2 text-gray-200 transition hover:border-violet-400/50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </Card>

      {/* PDF Document */}
      <div ref={containerRef} className="glass overflow-auto rounded-2xl border border-white/10 bg-gray-900/50 p-4 backdrop-blur-xl">
        <Document
          file={url}
          onLoadSuccess={onLoadSuccess}
          onLoadError={onLoadError}
          loading={
            <div className="flex items-center justify-center gap-2 py-24 text-gray-300">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span>Đang tải {title}...</span>
            </div>
          }
        >
          <div className="flex justify-center">
            <Page
              pageNumber={pageNumber}
              width={pageWidth}
              renderTextLayer={true}
              renderAnnotationLayer={true}
            />
          </div>
        </Document>
      </div>
    </div>
  );
}

export default PdfReader;
