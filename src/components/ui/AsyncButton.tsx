"use client";

import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import Button from "@/components/ui/Button";

type AsyncButtonProps = {
  idleLabel: string;
  pendingLabel?: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  isPending?: boolean;
  icon?: ReactNode;
};

export default function AsyncButton({
  idleLabel,
  pendingLabel = "Đang xử lý...",
  onClick,
  disabled,
  className,
  variant = "primary",
  size = "md",
  isPending = false,
  icon,
}: AsyncButtonProps) {
  return (
    <Button
      type="button"
      onClick={onClick}
      disabled={disabled || isPending}
      loading={isPending}
      icon={isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      className={className}
      variant={variant}
      size={size}
    >
      {isPending ? pendingLabel : idleLabel}
    </Button>
  );
}
