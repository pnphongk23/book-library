import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, Unlock } from "lucide-react";
import { getBookDetailBySlug } from "@/server/actions/books.actions";
import { getCheckoutSummary } from "@/server/actions/purchases.actions";
import { getBookReadingProgress } from "@/server/actions/reading-progress.actions";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import ReviewList from "@/components/books/ReviewList";
import ReviewForm from "@/components/books/ReviewForm";
import PurchaseCTAGroup from "@/components/premium/PurchaseCTAGroup";
import ContinueReadingBadge from "@/components/books/ContinueReadingBadge";
import { formatDate, formatPrice } from "@/lib/utils";

type BookDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function BookDetailPage({ params }: BookDetailPageProps) {
  const { slug } = await params;
  const result = await getBookDetailBySlug(slug);

  if (!result.success) notFound();

  const book = result.data;
  const chapters = (book.chapters ?? []).filter((chapter) => chapter.is_published);
  const reviews = book.reviews ?? [];
  const author = book.author_profiles;

  const checkoutSummaryResult = await getCheckoutSummary("BOOK", book.id);
  const isOwned = checkoutSummaryResult.success ? checkoutSummaryResult.data.isAlreadyOwned : false;
  const requiresPurchase = checkoutSummaryResult.success
    ? checkoutSummaryResult.data.requiresPurchase
    : Boolean(book.is_premium);

  const progressResult = await getBookReadingProgress(book.id);
  const readingProgress = progressResult.success ? progressResult.data : null;

  return (
    <div className="space-y-10">
      <section className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="overflow-hidden p-4">
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-gray-800/60">
            {book.cover_image_url ? (
              <Image src={book.cover_image_url} alt={book.title} fill className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-500">Không có ảnh bìa</div>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {book.is_premium ? <Badge variant="premium">Premium</Badge> : <Badge variant="free">Miễn phí</Badge>}
            {isOwned ? <Badge variant="published">Đã sở hữu</Badge> : null}
            <Badge variant={book.is_published ? "published" : "draft"}>
              {book.is_published ? "Đã xuất bản" : "Bản nháp"}
            </Badge>
          </div>

          <h1 className="text-3xl font-bold text-gray-100">{book.title}</h1>
          <p className="mt-2 text-gray-300">Tác giả: {author?.pen_name}</p>
          {author?.bio && (
            <p className="mt-2 text-sm text-gray-400 line-clamp-3">{author.bio}</p>
          )}
          <p className="mt-4 whitespace-pre-line text-gray-300">{book.description || "Chưa có mô tả."}</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-gray-800/40 p-4">
              <p className="text-sm text-gray-400">Giá</p>
              <p className="text-lg font-semibold text-amber-200">
                {book.is_premium && book.book_price_cents ? formatPrice(book.book_price_cents) : "Miễn phí"}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-gray-800/40 p-4">
              <p className="text-sm text-gray-400">Ngày xuất bản</p>
              <p className="text-lg font-semibold text-gray-100">{book.published_at ? formatDate(book.published_at) : "Chưa cập nhật"}</p>
            </div>
          </div>

          <div className="mt-6">
            <PurchaseCTAGroup
              canReadNow={!requiresPurchase}
              readHref={chapters[0] ? `/read/${book.slug}/${chapters[0].slug}` : `/books/${book.slug}`}
              checkoutHref={`/checkout?type=book&id=${book.id}`}
            />
          </div>
        </Card>
      </section>

      {readingProgress && (
        <section>
          <ContinueReadingBadge bookSlug={book.slug} progress={readingProgress} />
        </section>
      )}

      <section>
        <h2 className="mb-4 text-2xl font-semibold">Danh sách chương</h2>
        {chapters.length === 0 ? (
          <Card className="p-6 text-gray-300">Sách chưa có nội dung.</Card>
        ) : (
          <div className="space-y-3">
            {chapters.map((chapter) => (
              <Link
                key={chapter.id}
                href={`/read/${book.slug}/${chapter.slug}`}
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-gray-900/50 p-4 transition hover:border-violet-400/50"
              >
                <div>
                  <p className="font-medium text-gray-100">Chương {chapter.chapter_order}: {chapter.title}</p>
                  <p className="text-sm text-gray-400">Slug: {chapter.slug}</p>
                </div>
                <div className="flex items-center gap-2">
                  {chapter.is_free_preview ? (
                    <span className="inline-flex items-center gap-1 text-green-400">
                      <Unlock className="h-4 w-4" />
                      <span className="text-xs">Miễn phí</span>
                    </span>
                  ) : chapter.is_premium ? (
                    <span className="inline-flex items-center gap-1 text-amber-400">
                      <Lock className="h-4 w-4" />
                      <span className="text-xs">Premium</span>
                    </span>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold">Đánh giá ({reviews.length})</h2>
        <ReviewList reviews={reviews} />
        <Card className="mt-6 p-6">
          <h3 className="mb-4 text-lg font-semibold">Viết đánh giá</h3>
          <ReviewForm bookId={book.id} />
        </Card>
      </section>
    </div>
  );
}
