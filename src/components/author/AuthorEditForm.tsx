"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import FileUpload from "@/components/ui/FileUpload";
import { updateAuthorProfile } from "@/server/actions/authors.actions";

type AuthorEditFormProps = {
  initialValues: {
    pen_name: string;
    bio: string | null;
    avatar_url: string | null;
    social_links?: Record<string, string> | null;
  };
};

export default function AuthorEditForm({ initialValues }: AuthorEditFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [penName, setPenName] = useState(initialValues.pen_name);
  const [bio, setBio] = useState(initialValues.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(initialValues.avatar_url ?? "");
  const [website, setWebsite] = useState(initialValues.social_links?.website ?? "");
  const [facebook, setFacebook] = useState(initialValues.social_links?.facebook ?? "");
  const [twitter, setTwitter] = useState(initialValues.social_links?.twitter ?? "");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    if (!penName.trim()) {
      setError("Vui lòng nhập bút danh");
      setLoading(false);
      return;
    }

    const socialLinks: Record<string, string> = {};
    if (website) socialLinks.website = website;
    if (facebook) socialLinks.facebook = facebook;
    if (twitter) socialLinks.twitter = twitter;

    const result = await updateAuthorProfile({
      pen_name: penName.trim(),
      bio: bio.trim() || null,
      avatar_url: avatarUrl || null,
      social_links: Object.keys(socialLinks).length > 0 ? socialLinks : null,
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
        <Input
          name="pen_name"
          value={penName}
          onChange={(e) => setPenName(e.target.value)}
          placeholder="Nhập bút danh"
          required
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-300">Tiểu sử</label>
        <Textarea
          name="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Giới thiệu ngắn về bạn..."
          rows={4}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-300">Ảnh đại diện</label>
        <FileUpload
          bucket="avatars"
          maxSizeMB={5}
          accept="image/jpeg,image/png,image/webp"
          preview
          currentUrl={avatarUrl || undefined}
          label="Tải ảnh đại diện"
          onUploadComplete={(url) => setAvatarUrl(url)}
        />
      </div>

      <div className="space-y-3">
        <label className="mb-1 block text-sm font-medium text-gray-300">Mạng xã hội</label>
        <div>
          <label className="mb-1 block text-xs text-gray-400">Website</label>
          <Input
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://yourwebsite.com"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-400">Facebook</label>
          <Input
            name="facebook"
            value={facebook}
            onChange={(e) => setFacebook(e.target.value)}
            placeholder="https://facebook.com/yourprofile"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-400">Twitter / X</label>
          <Input
            name="twitter"
            value={twitter}
            onChange={(e) => setTwitter(e.target.value)}
            placeholder="https://twitter.com/yourhandle"
          />
        </div>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <Button type="submit" variant="primary" className="w-full" disabled={loading}>
        {loading ? "Đang cập nhật..." : "Lưu thay đổi"}
      </Button>
    </form>
  );
}
