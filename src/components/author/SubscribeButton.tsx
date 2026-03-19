"use client";

import { useState, useTransition } from "react";
import { toggleSubscription } from "@/server/actions/subscriptions.actions";
import AsyncButton from "@/components/ui/AsyncButton";
import { Bell, BellOff } from "lucide-react";

interface SubscribeButtonProps {
  authorId: string;
  initialSubscribed: boolean;
}

export default function SubscribeButton({ authorId, initialSubscribed }: SubscribeButtonProps) {
  const [subscribed, setSubscribed] = useState(initialSubscribed);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    startTransition(async () => {
      const result = await toggleSubscription(authorId);
      if (result.success) {
        setSubscribed(result.data.subscribed);
      }
    });
  }

  return (
    <AsyncButton
      onClick={handleToggle}
      isPending={isPending}
      variant={subscribed ? "ghost" : "secondary"}
      className="gap-2"
      icon={subscribed ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
      idleLabel={subscribed ? "Đang theo dõi" : "Theo dõi"}
      pendingLabel={subscribed ? "Đang cập nhật..." : "Đang theo dõi..."}
    />
  );
}
