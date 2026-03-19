import { redirect } from "next/navigation";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import CheckoutSummaryCard from "@/components/checkout/CheckoutSummaryCard";
import PurchaseCTAGroup from "@/components/premium/PurchaseCTAGroup";
import { getCheckoutSummary } from "@/server/actions/purchases.actions";
import CheckoutSubmitButton from "./submit-button";

type CheckoutPageProps = {
  searchParams: Promise<{
    type?: string;
    id?: string;
  }>;
};

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const params = await searchParams;
  const type = params.type === "chapter" ? "CHAPTER" : params.type === "book" ? "BOOK" : null;
  const id = params.id?.trim() ?? "";

  if (!type || !id) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-2xl font-semibold text-gray-100">Checkout không hợp lệ</h1>
        <p className="mt-2 text-gray-400">Thiếu thông tin nội dung cần thanh toán.</p>
        <Button href="/books" variant="secondary" className="mt-6">Quay về danh sách sách</Button>
      </Card>
    );
  }

  const summaryResult = await getCheckoutSummary(type, id);
  if (!summaryResult.success) {
    if (summaryResult.error === "Vui lòng đăng nhập") {
      redirect(`/auth/login?callbackUrl=${encodeURIComponent(`/checkout?type=${params.type}&id=${id}`)}`);
    }

    return (
      <Card className="p-8 text-center">
        <h1 className="text-2xl font-semibold text-gray-100">Không thể tải checkout</h1>
        <p className="mt-2 text-gray-400">{summaryResult.error}</p>
        <Button href="/books" variant="secondary" className="mt-6">Quay lại sách</Button>
      </Card>
    );
  }

  const summary = summaryResult.data;
  const readHref =
    summary.targetType === "CHAPTER" && summary.chapterSlug
      ? `/read/${summary.bookSlug}/${summary.chapterSlug}`
      : `/books/${summary.bookSlug}`;
  const checkoutHref = `/checkout?type=${summary.targetType === "BOOK" ? "book" : "chapter"}&id=${summary.targetId}`;

  if (!summary.requiresPurchase) {
    return (
      <div className="mx-auto grid max-w-3xl gap-6">
        <CheckoutSummaryCard summary={summary} />
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-emerald-300">Bạn đã có quyền truy cập</h2>
          <p className="mt-2 text-gray-300">Bạn có thể đọc ngay mà không cần thanh toán thêm.</p>
          <div className="mt-4">
            <PurchaseCTAGroup canReadNow readHref={readHref} checkoutHref={checkoutHref} />
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <CheckoutSummaryCard summary={summary} />
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-gray-100">Xác nhận thanh toán</h2>
        <p className="mt-2 text-gray-300">
          Demo môi trường thực hành: bấm thanh toán để ghi nhận mua hàng thành công.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <CheckoutSubmitButton type={summary.targetType} id={summary.targetId} />
          <Button href={`/books/${summary.bookSlug}`} variant="ghost">Huỷ</Button>
        </div>
      </Card>
    </div>
  );
}
