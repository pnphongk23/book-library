import { Lock } from "lucide-react";
import Button from "@/components/ui/Button";
import PurchaseCTAGroup from "@/components/premium/PurchaseCTAGroup";

type PremiumPaywallProps = {
  title?: string;
  reason?: string;
  bookId?: string;
  chapterId?: string;
  isLoggedIn?: boolean;
};

export function PremiumPaywall({
  title = "Nội dung premium",
  reason = "Bạn cần nâng cấp hoặc mua nội dung để tiếp tục đọc.",
  bookId,
  chapterId,
  isLoggedIn = false,
}: PremiumPaywallProps) {
  const buyHref = chapterId
    ? `/checkout?type=chapter&id=${chapterId}`
    : bookId
      ? `/checkout?type=book&id=${bookId}`
      : "/books";
  const loginHref = `/auth/login?callbackUrl=${encodeURIComponent(buyHref)}`;

  const checkoutHref = chapterId
    ? `/checkout?type=chapter&id=${chapterId}`
    : bookId
      ? `/checkout?type=book&id=${bookId}`
      : "/books";

  const canReadNow = false;
  const readHref = undefined;

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-violet-400/40 bg-gradient-to-br from-violet-900/30 to-cyan-900/20 p-8 backdrop-blur-xl">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-200">
        <Lock className="h-7 w-7" />
      </div>
      <h2 className="text-center text-2xl font-semibold text-gray-100">{title}</h2>
      <p className="mt-2 text-center text-gray-300">{reason}</p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {!isLoggedIn ? (
          <Button href={loginHref} variant="secondary">
            Đăng nhập để tiếp tục
          </Button>
        ) : null}
        <PurchaseCTAGroup canReadNow={canReadNow} readHref={readHref} checkoutHref={checkoutHref} />
      </div>
    </div>
  );
}

export default PremiumPaywall;
