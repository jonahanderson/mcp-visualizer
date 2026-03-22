import {
  AlertTriangle,
  BookOpen,
  Lightbulb,
  LucideIcon,
  ShieldCheck,
} from "lucide-react";

import { cn } from "@/lib/utils";

const variants: Record<
  "info" | "tip" | "warning" | "success",
  { className: string; icon: LucideIcon }
> = {
  info: {
    className: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-100",
    icon: BookOpen,
  },
  tip: {
    className: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-100",
    icon: Lightbulb,
  },
  warning: {
    className: "border-red-200 bg-red-50 text-red-900 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-100",
    icon: AlertTriangle,
  },
  success: {
    className: "border-green-200 bg-green-50 text-green-900 dark:border-green-500/20 dark:bg-green-500/10 dark:text-green-100",
    icon: ShieldCheck,
  },
};

export function Callout({
  title,
  children,
  variant = "info",
  className,
}: {
  title: string;
  children: React.ReactNode;
  variant?: keyof typeof variants;
  className?: string;
}) {
  const config = variants[variant];
  const Icon = config.icon;

  return (
    <div className={cn("rounded-xl border p-4", config.className, className)}>
      <div className="flex gap-3">
        <div className="mt-0.5">
          <Icon className="h-4 w-4" />
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-medium opacity-90">{title}</p>
          <div className="text-sm leading-6 opacity-75">{children}</div>
        </div>
      </div>
    </div>
  );
}
