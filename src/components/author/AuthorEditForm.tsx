"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { updateAuthorProfile } from "@/server/actions/authors.actions";

type AuthorEditFormProps = {
  initialValues: {
    pen_name: string;
    bio: string | null;
    avatar_url: string | null;
  };
};

export default function AuthorEditForm({ initialValues }: AuthorEditFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const penName = String(formData.get("pen_name") ?? "").trim();
    const bio = String(formData.get("bio") ?? "").trim();
    const avatarUrl = String(formData.get("avatar_url") ?? "").trim();

    if (!penName) {
      setError("Vui lòng nhập bút danh");
      setLoading(false);
      return;
    }

    const result = await updateAuthorProfile({
      pen_name: penName,
      bio: bio || null,
      avatar_url: avatarUrl || null,
    });

    if (!result.success) {
      setError(result.error ?? "Có lỗi xảy ra");
      setLoading(false);
      return;
    }

    router.push("/author/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-300">Bút danh *</label>
        <Input name="pen_name" defaultValue={initialValues.pen_name} placeholder="Nhập bút danh" required />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-300">Tiểu sử</label>
        <Textarea
          name="bio"
          defaultValue={initialValues.bio ?? ""}
          placeholder="Giới thiệu ngắn về bạn..."
          rows={4}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-300">Avatar URL</label>
        <Input
          name="avatar_url"
          defaultValue={initialValues.avatar_url ?? ""}
          placeholder="https://..."
        />
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <Button type="submit" variant="primary" className="w-full" disabled={loading}>
        {loading ? "Đang cập nhật..." : "Lưu thay đổi"}
      </Button>
    </form>
  );
}
