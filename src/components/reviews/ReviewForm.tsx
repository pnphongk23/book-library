"use client";

import { useState, useTransition } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { createReview } from "@/server/actions/reviews.actions";
import { Star } from "lucide-react";

interface ReviewFormProps {
  bookId: string;
}

export default function ReviewForm({ bookId }: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (rating === 0) {
      setError("Vui lòng chọn số sao");
      return;
    }

    const fd = new FormData(e.currentTarget);
    const title = fd.get("title") as string;
    const content = fd.get("content") as string;

    startTransition(async () => {
      const result = await createReview({
        bookId,
        rating,
        title: title || undefined,
        content,
      });

      if (result.success) {
        setSuccess(true);
        setRating(0);
        (e.target as HTMLFormElement).reset();
      } else {
        setError(result.error ?? "Có lỗi xảy ra");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-300">Đánh giá</label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              className="transition-transform hover:scale-110"
            >
              <Star
                className={`h-6 w-6 ${
                  star <= (hoverRating || rating)
                    ? "fill-amber-400 text-amber-400"
                    : "text-gray-600"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-300">Tiêu đề (tùy chọn)</label>
        <Input name="title" placeholder="Tóm tắt đánh giá..." />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-300">Nội dung *</label>
        <Textarea name="content" placeholder="Chia sẻ cảm nhận của bạn..." rows={3} required />
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      {success && <p className="text-sm text-emerald-400">Đánh giá thành công!</p>}

      <Button type="submit" variant="primary" disabled={isPending}>
        {isPending ? "Đang gửi..." : "Gửi đánh giá"}
      </Button>
    </form>
  );
}
