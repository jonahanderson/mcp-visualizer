import * as React from "react";

import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-32 w-full rounded-xl bg-input px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/60",
        className,
      )}
      {...props}
    />
  );
});

Textarea.displayName = "Textarea";
