import PremiumPaywall from "@/components/premium/PremiumPaywall";

type AccessGateBannerProps = {
  reason: string;
  bookId: string;
  chapterId: string;
  isLoggedIn: boolean;
};

export default function AccessGateBanner({
  reason,
  bookId,
  chapterId,
  isLoggedIn,
}: AccessGateBannerProps) {
  return (
    <PremiumPaywall
      title="Chương này cần quyền truy cập premium"
      reason={reason}
      bookId={bookId}
      chapterId={chapterId}
      isLoggedIn={isLoggedIn}
    />
  );
}
