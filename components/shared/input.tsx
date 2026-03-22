import * as React from "react";

import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "flex h-11 w-full rounded-xl bg-input px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/60",
          className,
        )}
        {...props}
      />
    );
  },
);

Input.displayName = "Input";
