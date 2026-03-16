import Card from "@/components/ui/Card";
import { Star } from "lucide-react";
import type { ReviewItem } from "@/types";

interface ReviewListProps {
  reviews: ReviewItem[];
}

export default function ReviewList({ reviews }: ReviewListProps) {
  if (reviews.length === 0) {
    return (
      <p className="py-4 text-center text-gray-400">Chưa có đánh giá nào.</p>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <Card key={review.id} className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${i < review.rating ? "fill-amber-400 text-amber-400" : "text-gray-600"}`}
                  />
                ))}
              </div>
              <span className="text-sm font-medium text-gray-200">
                {review.profiles?.name ?? "Ẩn danh"}
              </span>
            </div>
            <span className="text-xs text-gray-500">
              {new Date(review.created_at).toLocaleDateString("vi-VN")}
            </span>
          </div>
          {review.title && (
            <h4 className="mt-2 font-semibold text-gray-100">{review.title}</h4>
          )}
          <p className="mt-1 text-sm text-gray-400">{review.content}</p>
        </Card>
      ))}
    </div>
  );
}
