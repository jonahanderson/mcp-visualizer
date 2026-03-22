"use client";

import { ThemeProvider } from "next-themes";

import { ExplorerProvider } from "@/lib/store/explorer-context";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <ExplorerProvider>{children}</ExplorerProvider>
    </ThemeProvider>
  );
}
