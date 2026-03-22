import * as React from "react";

import { cn } from "@/lib/utils";

const styles = {
  neutral: "bg-foreground/6 text-foreground",
  success: "bg-success/15 text-success",
  warning: "bg-warning/18 text-warning",
  danger: "bg-danger/16 text-danger",
  accent: "bg-primary/14 text-primary",
} as const;

export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: keyof typeof styles;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        styles[tone],
        className,
      )}
      {...props}
    />
  );
}
