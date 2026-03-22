import * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = {
  variant: {
    primary:
      "bg-primary text-primary-foreground hover:bg-primary/90 shadow-glow",
    secondary:
      "bg-secondary text-secondary-foreground hover:bg-secondary/85",
    ghost:
      "bg-transparent text-foreground hover:bg-foreground/5 hover:text-foreground",
    outline:
      "border border-border bg-background/70 text-foreground hover:bg-accent hover:text-accent-foreground",
    danger: "bg-danger text-white hover:opacity-90",
  },
  size: {
    sm: "h-9 px-3 text-sm",
    md: "h-11 px-4 text-sm",
    lg: "h-12 px-5 text-base",
  },
} as const;

type ButtonVariant = keyof typeof buttonVariants.variant;
type ButtonSize = keyof typeof buttonVariants.size;

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
          buttonVariants.variant[variant],
          buttonVariants.size[size],
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";
