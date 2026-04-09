import { Lock, BookOpen } from "lucide-react";
import Button from "@/components/ui/Button";
import PurchaseButton from "@/components/premium/PurchaseButton";
import { formatPrice } from "@/lib/utils";

type PremiumPaywallProps = {
  bookId: string;
  bookTitle: string;
  bookDescription?: string | null;
  priceCents: number;
  freePreviewCount?: number;
  isLoggedIn: boolean;
  currentPath: string;
};

export function PremiumPaywall({
  bookId,
  bookTitle,
  bookDescription,
  priceCents,
  freePreviewCount,
  isLoggedIn,
  currentPath,
}: PremiumPaywallProps) {
  const loginHref = `/auth/login?callbackUrl=${encodeURIComponent(currentPath)}`;

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-violet-400/40 bg-gradient-to-br from-violet-900/30 to-cyan-900/20 p-8 backdrop-blur-xl">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-200">
        <Lock className="h-7 w-7" />
      </div>

      <h2 className="text-center text-2xl font-semibold text-gray-100">{bookTitle}</h2>

      {bookDescription ? (
        <p className="mt-2 line-clamp-3 text-center text-gray-300">{bookDescription}</p>
      ) : null}

      <div className="mt-4 text-center">
        <span className="text-2xl font-bold text-amber-200">{formatPrice(priceCents)}</span>
      </div>

      {freePreviewCount && freePreviewCount > 0 ? (
        <p className="mt-3 flex items-center justify-center gap-2 text-sm text-cyan-300">
          <BookOpen className="h-4 w-4" />
          Bạn có thể đọc thử {freePreviewCount} chương miễn phí trước khi mua
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {isLoggedIn ? (
          <PurchaseButton bookId={bookId} priceCents={priceCents} />
        ) : (
          <Button href={loginHref} variant="secondary">
            Đăng nhập để mua
          </Button>
        )}
      </div>
    </div>
  );
}

export default PremiumPaywall;
