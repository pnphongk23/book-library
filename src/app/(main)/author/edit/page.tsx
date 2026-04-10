import { redirect } from "next/navigation";
import { getAuthorOwnProfile } from "@/server/actions/authors.actions";
import Card from "@/components/ui/Card";
import AuthorEditForm from "@/components/author/AuthorEditForm";

export default async function AuthorEditPage() {
  const profileResult = await getAuthorOwnProfile();

  if (!profileResult.success) {
    if (profileResult.error === "Vui lòng đăng nhập") {
      redirect("/auth/login");
    }

    redirect("/author/register");
  }

  const profile = profileResult.data;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-3xl font-bold">Chỉnh sửa hồ sơ tác giả</h1>
      <p className="text-gray-400">
        Cập nhật bút danh, tiểu sử và ảnh đại diện của bạn.
      </p>
      <Card className="p-6">
        <AuthorEditForm
          initialValues={{
            pen_name: profile.pen_name,
            bio: profile.bio,
            avatar_url: profile.avatar_url,
            social_links: profile.social_links ?? null,
          }}
        />
      </Card>
    </div>
  );
}
