"use client";

import { Suspense, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { loginUser } from "@/server/actions/auth.actions";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const searchParams = useSearchParams();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const currentCallbackUrl = searchParams.get("callbackUrl");

    startTransition(async () => {
      const result = await loginUser({ email, password });

      if (!result.success) {
        setError(result.error || "Thông tin đăng nhập không hợp lệ.");
        return;
      }

      const redirectTo =
        currentCallbackUrl && currentCallbackUrl.startsWith("/") && !currentCallbackUrl.startsWith("//")
          ? currentCallbackUrl
          : "/";

      router.push(redirectTo);
      router.refresh();
    });
  };

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="mb-1 text-2xl font-semibold text-gray-100">Đăng nhập</h1>
      <p className="mb-6 text-sm text-gray-400">Chào mừng bạn quay trở lại BookLibrary</p>

      <form onSubmit={onSubmit} className="space-y-4">
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input
          label="Mật khẩu"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error ? <p className="text-sm text-red-400">{error}</p> : null}
        <Button type="submit" loading={isPending} className="w-full">
          Đăng nhập
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-gray-400">
        Chưa có tài khoản?{" "}
        <Link href="/auth/register" className="text-violet-300 hover:text-violet-200">
          Đăng ký ngay
        </Link>
      </p>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Card className="p-6 sm:p-8"><p className="text-gray-400">Đang tải...</p></Card>}>
      <LoginForm />
    </Suspense>
  );
}
