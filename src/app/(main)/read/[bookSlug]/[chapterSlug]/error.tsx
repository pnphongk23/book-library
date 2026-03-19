"use client";

import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";

export default function ReaderError({ reset }: { reset: () => void }) {
  return (
    <Card className="p-8 text-center">
      <h1 className="text-2xl font-semibold text-gray-100">Không thể tải nội dung đọc</h1>
      <p className="mt-2 text-gray-400">Đã có lỗi xảy ra trong quá trình tải chương.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={reset} variant="secondary">Thử lại</Button>
        <Button href="/books" variant="ghost">Danh sách sách</Button>
      </div>
    </Card>
  );
}
