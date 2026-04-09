"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { purchaseBook } from "@/server/actions/purchases.actions";
import { formatPrice } from "@/lib/utils";
import { Crown, Check, AlertCircle, Loader2 } from "lucide-react";

type PurchaseButtonProps = {
  bookId: string;
  priceCents: number;
};

export default function PurchaseButton({ bookId, priceCents }: PurchaseButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handlePurchase = () => {
    setError(null);
    startTransition(async () => {
      const result = await purchaseBook(bookId);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setSuccessMessage(result.message ?? "Mua thành công!");

      // Redirect after brief delay so user sees success message
      setTimeout(() => {
        router.push(result.data.redirectTo);
        router.refresh();
      }, 800);
    });
  };

  if (successMessage) {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-emerald-500/20 px-4 py-2 text-emerald-300">
        <Check className="h-5 w-5" />
        <span className="text-sm font-medium">{successMessage}</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        onClick={handlePurchase}
        disabled={isPending}
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 px-6 py-3 font-semibold text-white shadow-lg transition hover:from-violet-600 hover:to-cyan-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Đang xử lý...
          </>
        ) : (
          <>
            <Crown className="h-4 w-4" />
            Mua ngay {formatPrice(priceCents)}
          </>
        )}
      </button>
      {error ? (
        <div className="flex items-center gap-2 text-sm text-red-400">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      ) : null}
    </div>
  );
}
