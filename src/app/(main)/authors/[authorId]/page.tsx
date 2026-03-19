import Link from "next/link";
import { notFound } from "next/navigation";
import { getAuthorProfile, getAuthorBooks } from "@/server/actions/authors.actions";
import { checkSubscription } from "@/server/actions/subscriptions.actions";
import BookGrid from "@/components/books/BookGrid";
import SubscribeButton from "@/components/author/SubscribeButton";
import Card from "@/components/ui/Card";

type AuthorPageProps = {
  params: Promise<{ authorId: string }>;
};

export default async function AuthorPage({ params }: AuthorPageProps) {
  const { authorId } = await params;

  const [authorResult, booksResult, subResult] = await Promise.all([
    getAuthorProfile(authorId),
    getAuthorBooks(authorId),
    checkSubscription(authorId),
  ]);

  if (!authorResult.success) notFound();

  const author = authorResult.data;
  const books = booksResult.success ? booksResult.data : [];
  const subscribed = subResult.success ? subResult.data.subscribed : false;

  return (
    <div className="space-y-8">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-100">{author.pen_name}</h1>
            <p className="mt-2 text-gray-300">{author.bio || "Tác giả chưa cập nhật tiểu sử."}</p>
          </div>
          <SubscribeButton authorId={authorId} initialSubscribed={subscribed} />
        </div>
      </Card>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Sách của tác giả ({books.length})</h2>
          <Link href="/books" className="text-sm text-violet-300">Khám phá thêm</Link>
        </div>

        {booksResult.success ? (
          <BookGrid books={books} />
        ) : (
          <Card className="p-6 text-gray-300">Không thể tải danh sách sách của tác giả ở thời điểm hiện tại.</Card>
        )}
      </section>
    </div>
  );
}
