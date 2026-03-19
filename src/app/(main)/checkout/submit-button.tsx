"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { completeCheckout } from "@/server/actions/purchases.actions";
import AsyncButton from "@/components/ui/AsyncButton";

type CheckoutSubmitButtonProps = {
  type: "BOOK" | "CHAPTER";
  id: string;
};

export default function CheckoutSubmitButton({ type, id }: CheckoutSubmitButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const onSubmit = () => {
    startTransition(async () => {
      const result = await completeCheckout(type, id);
      if (!result.success) {
        return;
      }

      router.push(result.data.redirectTo);
      router.refresh();
    });
  };

  return (
    <AsyncButton
      idleLabel="Thanh toán ngay"
      pendingLabel="Đang xử lý thanh toán..."
      onClick={onSubmit}
      isPending={isPending}
    />
  );
}
