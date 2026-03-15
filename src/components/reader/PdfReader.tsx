"use client";

import { Download } from "lucide-react";
import Button from "@/components/ui/Button";

type PdfReaderProps = {
  url: string;
  title?: string;
};

export function PdfReader({ url, title = "Tài liệu PDF" }: PdfReaderProps) {
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-gray-900/40">
        <iframe src={url} title={title} className="h-[75vh] w-full" />
      </div>
      <div className="flex justify-end">
        <Button href={url} target="_blank" rel="noopener noreferrer" variant="secondary" icon={<Download className="h-4 w-4" />}>
          Tải xuống PDF
        </Button>
      </div>
    </div>
  );
}

export default PdfReader;
