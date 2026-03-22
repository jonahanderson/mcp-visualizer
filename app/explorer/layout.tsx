import { Suspense } from "react";

import { ExplorerShell } from "@/components/explorer/shell";

export default function ExplorerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-screen max-w-6xl px-4 py-10 text-sm text-muted-foreground">
          Loading explorer...
        </div>
      }
    >
      <ExplorerShell>{children}</ExplorerShell>
    </Suspense>
  );
}
