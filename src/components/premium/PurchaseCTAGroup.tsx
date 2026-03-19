import { Crown } from "lucide-react";
import Button from "@/components/ui/Button";

type PurchaseCTAGroupProps = {
  canReadNow: boolean;
  readHref?: string;
  checkoutHref: string;
};

export default function PurchaseCTAGroup({
  canReadNow,
  readHref,
  checkoutHref,
}: PurchaseCTAGroupProps) {
  if (canReadNow && readHref) {
    return (
      <div className="flex flex-wrap gap-3">
        <Button href={readHref}>
          Đọc ngay
        </Button>
        <Button href="/library" variant="ghost">
          Vào thư viện
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Button href={checkoutHref} icon={<Crown className="h-4 w-4" />}>
        Mua quyền truy cập
      </Button>
      <Button href="/library" variant="ghost">
        Xem thư viện
      </Button>
    </div>
  );
}
