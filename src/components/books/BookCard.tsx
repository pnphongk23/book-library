import Image from "next/image";
import Link from "next/link";
import { Star, Crown } from "lucide-react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { formatPrice, cn } from "@/lib/utils";

type BookCardProps = {
  book: {
    id: string;
    title: string;
    slug: string;
    description?: string | null;
    cover_image_url?: string | null;
    is_premium?: boolean;
    book_price_cents?: number | null;
    reviews?: Array<{ rating: number }>;
    author_profiles?:
      | { pen_name: string; profiles?: { name: string } | null }
      | Array<{ pen_name: string; profiles?: { name: string } | null }>
      | null;
  };
};

function getAuthorName(
  profiles:
    | { pen_name: string; profiles?: { name: string } | null }
    | Array<{ pen_name: string; profiles?: { name: string } | null }>
    | null
    | undefined,
): string {
  if (!profiles) return "Tác giả chưa cập nhật";
  const p = Array.isArray(profiles) ? profiles[0] : profiles;
  return p?.pen_name || p?.profiles?.name || "Tác giả chưa cập nhật";
}

export function BookCard({ book }: BookCardProps) {
  const ratings = book.reviews?.map((r) => r.rating) ?? [];
  const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
  const isPremium = book.is_premium ?? false;

  return (
    <Link href={`/books/${book.slug}`} className="group block">
      <Card className="overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-violet-400/50 hover:shadow-[0_0_30px_rgba(139,92,246,0.25)]">
        <div className="h-1 bg-gradient-to-r from-fuchsia-500 via-violet-500 to-cyan-400" />

        <div className="p-4">
          <div className="relative mb-4 aspect-[3/4] overflow-hidden rounded-xl bg-gray-800/60">
            {book.cover_image_url ? (
              <Image src={book.cover_image_url} alt={book.title} fill className="object-cover transition duration-500 group-hover:scale-105" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-500">Không có ảnh bìa</div>
            )}
          </div>

          <div className="mb-2 flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 text-base font-semibold text-gray-100">{book.title}</h3>
            {isPremium ? (
              <Badge variant="premium" className="gap-1"><Crown className="h-3 w-3" /> Premium</Badge>
            ) : (
              <Badge variant="free">Miễn phí</Badge>
            )}
          </div>

          <p className="text-sm text-gray-300">
            {getAuthorName(book.author_profiles)}
          </p>

          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-1 text-amber-300">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className={cn("h-4 w-4", i < Math.round(avg) ? "fill-current" : "opacity-30")} />
              ))}
              <span className="ml-1 text-xs text-gray-400">({ratings.length})</span>
            </div>

            <p className="text-sm font-medium text-cyan-300">
              {isPremium && book.book_price_cents ? formatPrice(book.book_price_cents) : "Đọc ngay"}
            </p>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export default BookCard;
