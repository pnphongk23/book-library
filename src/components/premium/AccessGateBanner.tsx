import PremiumPaywall from "@/components/premium/PremiumPaywall";

type AccessGateBannerProps = {
  reason: string;
  bookId: string;
  bookTitle: string;
  bookDescription?: string | null;
  priceCents: number;
  freePreviewCount?: number;
  isLoggedIn: boolean;
  currentPath: string;
};

export default function AccessGateBanner({
  bookId,
  bookTitle,
  bookDescription,
  priceCents,
  freePreviewCount,
  isLoggedIn,
  currentPath,
}: AccessGateBannerProps) {
  return (
    <PremiumPaywall
      bookId={bookId}
      bookTitle={bookTitle}
      bookDescription={bookDescription}
      priceCents={priceCents}
      freePreviewCount={freePreviewCount}
      isLoggedIn={isLoggedIn}
      currentPath={currentPath}
    />
  );
}
