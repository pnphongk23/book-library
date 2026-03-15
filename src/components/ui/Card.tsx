import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        "glass bg-gray-900/50 backdrop-blur-xl border border-white/10 rounded-2xl",
        className,
      )}
    />
  );
}

export default Card;
