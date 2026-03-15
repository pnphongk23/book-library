"use client";

import { cn } from "@/lib/utils";
import type { TextareaHTMLAttributes } from "react";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  error?: string;
  wrapperClassName?: string;
};

export function Textarea({ label, error, className, wrapperClassName, id, ...props }: TextareaProps) {
  const textareaId = id ?? props.name;

  return (
    <div className={cn("space-y-2", wrapperClassName)}>
      {label ? (
        <label htmlFor={textareaId} className="block text-sm font-medium text-gray-200">
          {label}
        </label>
      ) : null}
      <textarea
        id={textareaId}
        {...props}
        className={cn(
          "min-h-28 w-full rounded-xl border border-gray-700 bg-gray-800/50 px-3 py-2 text-gray-100 outline-none transition placeholder:text-gray-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20",
          error && "border-red-500/70 focus:border-red-500 focus:ring-red-500/20",
          className,
        )}
      />
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
    </div>
  );
}

export default Textarea;
