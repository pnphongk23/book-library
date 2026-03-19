"use client";

import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";

export default function HistoryError({ reset }: { reset: () => void }) {
  return (
    <Card className="p-8 text-center">
      <h1 className="text-2xl font-semibold text-gray-100">Không thể tải lịch sử đọc</h1>
      <p className="mt-2 text-gray-400">Đã có lỗi trong quá trình tải lịch sử đọc của bạn.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={reset} variant="secondary">Thử lại</Button>
        <Button href="/library" variant="ghost">Về thư viện</Button>
      </div>
    </Card>
  );
}
