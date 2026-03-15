"use client";

import { useState, useTransition } from "react";
import { toggleSubscription } from "@/server/actions/subscriptions.actions";
import Button from "@/components/ui/Button";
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
    <Button
      onClick={handleToggle}
      disabled={isPending}
      variant={subscribed ? "ghost" : "secondary"}
      className="gap-2"
    >
      {subscribed ? (
        <>
          <BellOff className="h-4 w-4" /> Đang theo dõi
        </>
      ) : (
        <>
          <Bell className="h-4 w-4" /> Theo dõi
        </>
      )}
    </Button>
  );
}
