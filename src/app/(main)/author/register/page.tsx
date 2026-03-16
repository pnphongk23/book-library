import { redirect } from "next/navigation";
import { getAuthorOwnProfile } from "@/server/actions/authors.actions";
import Card from "@/components/ui/Card";
import AuthorRegisterForm from "@/components/author/AuthorRegisterForm";

export default async function AuthorRegisterPage() {
  const ownProfileResult = await getAuthorOwnProfile();
  if (ownProfileResult.success) {
    redirect("/author/dashboard");
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-3xl font-bold">Đăng ký Tác giả</h1>
      <p className="text-gray-400">
        Trở thành tác giả để chia sẻ tác phẩm của bạn với cộng đồng độc giả.
      </p>
      <Card className="p-6">
        <AuthorRegisterForm />
      </Card>
    </div>
  );
}
