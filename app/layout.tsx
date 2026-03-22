import type { Metadata } from "next";

import { AppShell } from "@/components/layout/app-shell";
import { AppProviders } from "@/components/layout/providers";

import "./globals.css";

export const metadata: Metadata = {
  title: "MCP Explorer",
  description:
    "Inspect remote MCP servers, understand tools/resources/prompts, and learn how agents actually use them.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AppProviders>
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
