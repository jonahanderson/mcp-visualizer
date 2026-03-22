"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/shared/button";
import { cn } from "@/lib/utils";

export function JsonViewer({
  value,
  className,
}: {
  value: unknown;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const text = JSON.stringify(value, null, 2);

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-background/90", className)}>
      <div className="flex items-center justify-between border-b border-border/80 px-4 py-2.5">
        <span className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          JSON-RPC
        </span>
        <Button
          size="sm"
          variant="ghost"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1200);
          }}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre className="overflow-x-auto p-4 text-sm leading-6 text-foreground/90">
        <code>{text}</code>
      </pre>
    </div>
  );
}
