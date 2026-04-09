"use client";

import { useState, useTransition } from "react";
import Select from "@/components/ui/Select";
import { updateUserRole } from "@/server/actions/users.actions";
import type { Role } from "@/types";

interface UserRoleSelectProps {
  userId: string;
  currentRole: Role;
}

export default function UserRoleSelect({ userId, currentRole }: UserRoleSelectProps) {
  const [isPending, startTransition] = useTransition();
  const [role, setRole] = useState<Role>(currentRole);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newRole = e.target.value as Role;
    if (newRole === role) return;

    setFeedback(null);
    startTransition(async () => {
      const result = await updateUserRole(userId, newRole);
      if (result.success) {
        setRole(result.data.role);
        setFeedback({ type: "success", message: "Đã cập nhật vai trò" });
        setTimeout(() => setFeedback(null), 3000);
      } else {
        setFeedback({ type: "error", message: result.error ?? "Có lỗi xảy ra" });
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <Select
        value={role}
        onChange={handleChange}
        disabled={isPending}
        className={`w-28 text-xs ${isPending ? "opacity-50" : ""}`}
      >
        <option value="READER">READER</option>
        <option value="AUTHOR">AUTHOR</option>
        <option value="ADMIN">ADMIN</option>
      </Select>
      {isPending && <span className="text-xs text-gray-400">...</span>}
      {feedback && (
        <span className={`text-xs ${feedback.type === "success" ? "text-green-400" : "text-red-400"}`}>
          {feedback.message}
        </span>
      )}
    </div>
  );
}
