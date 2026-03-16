"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { createAuthorProfile } from "@/server/actions/authors.actions";

export default function AuthorRegisterForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const fd = new FormData(e.currentTarget);
    const penName = fd.get("pen_name") as string;
    const bio = fd.get("bio") as string;

    if (!penName.trim()) {
      setError("Vui lòng nhập bút danh");
      setLoading(false);
      return;
    }

    const result = await createAuthorProfile({ pen_name: penName, bio: bio || null });

    if (!result.success) {
      setError(result.error ?? "Có lỗi xảy ra");
      setLoading(false);
      return;
    }

    router.push("/author/dashboard");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-300">Bút danh *</label>
        <Input name="pen_name" placeholder="Nhập bút danh của bạn" required />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-300">Tiểu sử</label>
        <Textarea name="bio" placeholder="Giới thiệu ngắn về bạn..." rows={4} />
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <Button type="submit" variant="primary" className="w-full" disabled={loading}>
        {loading ? "Đang xử lý..." : "Đăng ký tác giả"}
      </Button>
    </form>
  );
}
