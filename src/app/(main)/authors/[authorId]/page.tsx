import Link from "next/link";
import { notFound } from "next/navigation";
import { getAuthorPublicProfile, getAuthorBooks } from "@/server/actions/authors.actions";
import { checkSubscription } from "@/server/actions/subscriptions.actions";
import BookGrid from "@/components/books/BookGrid";
import SubscribeButton from "@/components/author/SubscribeButton";
import Card from "@/components/ui/Card";
import type { AuthorPublicProfile, BookListItem } from "@/types";

type AuthorPageProps = {
  params: Promise<{ authorId: string }>;
};

export default async function AuthorPage({ params }: AuthorPageProps) {
  const { authorId } = await params;

  const [authorResult, booksResult, subResult] = await Promise.all([
    getAuthorPublicProfile(authorId),
    getAuthorBooks(authorId),
    checkSubscription(authorId),
  ]);

  if (!authorResult.success || !authorResult.data) notFound();

  const author: AuthorPublicProfile = authorResult.data;
  const books: BookListItem[] = booksResult.success ? booksResult.data : [];
  const subscribed = subResult.success ? subResult.data.subscribed : false;

  return (
    <div className="space-y-8">
      <Card className="p-6">
        <div className="flex items-center justify-between">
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
        <BookGrid books={books} />
      </section>
    </div>
  );
}
