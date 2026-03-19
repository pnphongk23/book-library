"use client";

import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";

export default function CheckoutError({ reset }: { reset: () => void }) {
  return (
    <Card className="mx-auto max-w-3xl p-8 text-center">
      <h1 className="text-2xl font-semibold text-gray-100">Không thể tải checkout</h1>
      <p className="mt-2 text-gray-400">Đã có lỗi trong quá trình chuẩn bị thanh toán.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={reset} variant="secondary">Thử lại</Button>
        <Button href="/books" variant="ghost">Quay lại sách</Button>
      </div>
    </Card>
  );
}
