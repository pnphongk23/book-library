"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { registerUser } from "@/server/actions/auth.actions";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isPending, startTransition] = useTransition();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("name", name);
        formData.append("email", email);
        formData.append("password", password);

        const result = await registerUser(formData);
        if (!result.success) {
          setError(result.error);
          return;
        }

        setSuccess("Đăng ký thành công. Vui lòng đăng nhập.");
      } catch {
        setError("Không thể đăng ký. Vui lòng thử lại.");
      }
    });
  };

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="mb-1 text-2xl font-semibold text-gray-100">Tạo tài khoản</h1>
      <p className="mb-6 text-sm text-gray-400">Bắt đầu hành trình đọc sách cùng BookLibrary</p>

      <form onSubmit={onSubmit} className="space-y-4">
        <Input label="Họ và tên" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input
          label="Mật khẩu"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Input
          label="Xác nhận mật khẩu"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        {error ? <p className="text-sm text-red-400">{error}</p> : null}
        {success ? <p className="text-sm text-emerald-400">{success}</p> : null}

        <Button type="submit" loading={isPending} className="w-full">
          Đăng ký
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-gray-400">
        Đã có tài khoản?{" "}
        <Link href="/auth/login" className="text-violet-300 hover:text-violet-200">
          Đăng nhập
        </Link>
      </p>
    </Card>
  );
}
