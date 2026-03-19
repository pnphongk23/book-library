import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { formatPrice } from "@/lib/utils";
import type { CheckoutSummary } from "@/server/actions/purchases.actions";

type CheckoutSummaryCardProps = {
  summary: CheckoutSummary;
};

export default function CheckoutSummaryCard({ summary }: CheckoutSummaryCardProps) {
  return (
    <Card className="border-amber-400/30 bg-gray-900/70 p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-100">Tóm tắt thanh toán</h2>
        <Badge variant="premium">Premium</Badge>
      </div>

      <div className="space-y-2 text-sm text-gray-300">
        <p className="font-medium text-gray-100">{summary.title}</p>
        <p>{summary.subtitle}</p>
        <p>Loại nội dung: {summary.targetType === "BOOK" ? "Sách" : "Chương"}</p>
      </div>

      <div className="mt-6 rounded-xl border border-white/10 bg-gray-800/60 p-4">
        <p className="text-sm text-gray-400">Tổng thanh toán</p>
        <p className="mt-1 text-2xl font-semibold text-amber-200">{formatPrice(summary.priceCents)}</p>
      </div>
    </Card>
  );
}
