"use client";

import { Compass, Database, FileCode2, FlaskConical, Home, SearchCode, WandSparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

import { QueryAwareLink, useTargetUrl } from "./shared";

const NAV_ITEMS = [
  { href: "/explorer", label: "Overview", icon: Compass },
  { href: "/explorer/tools", label: "Tools", icon: SearchCode },
  { href: "/explorer/resources", label: "Resources", icon: Database },
  { href: "/explorer/prompts", label: "Prompts", icon: FileCode2 },
  { href: "/explorer/inspector", label: "Inspector", icon: FlaskConical },
  { href: "/explorer/teach", label: "Teach Me", icon: WandSparkles },
  { href: "/explorer/simulate", label: "Simulation", icon: Compass },
] as const;

const RAIL_ITEMS = [
  "What MCP is",
  "How connection works",
  "How an agent discovers capabilities",
  "How tools differ from resources",
  "Why schemas matter",
  "What a tool call lifecycle looks like",
  "Common failure modes",
] as const;

export function ExplorerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const targetUrl = useTargetUrl();

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1600px] flex-col px-4 pb-8 pt-4 lg:flex-row lg:gap-6 lg:px-6">
      <aside className="mb-6 w-full shrink-0 lg:sticky lg:top-4 lg:mb-0 lg:h-[calc(100vh-2rem)] lg:w-[300px]">
        <div className="flex h-full flex-col gap-4 rounded-[28px] border border-border/80 bg-card/70 p-5 shadow-glow backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex items-center gap-3">
              <div className="rounded-2xl bg-primary/14 p-2 text-primary">
                <Home className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-xl font-semibold text-foreground">
                  MCP Explorer
                </div>
                <div className="text-xs text-muted-foreground">
                  Inspector + tutorial
                </div>
              </div>
            </Link>
            <ThemeToggle />
          </div>

          <div className="rounded-2xl border border-border/70 bg-background/70 p-4">
            <div className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">
              Current Target
            </div>
            <div className="mt-2 break-all text-sm leading-6 text-foreground">
              {targetUrl ?? "No server selected yet"}
            </div>
          </div>

          <nav className="space-y-2">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              return (
                <QueryAwareLink
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-glow"
                      : "bg-background/50 text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </QueryAwareLink>
              );
            })}
          </nav>

          <div className="rounded-2xl border border-border/70 bg-gradient-to-br from-background to-primary/6 p-4">
            <div className="text-sm font-medium text-foreground">Tutorial Rail</div>
            <div className="mt-3 space-y-2">
              {RAIL_ITEMS.map((item) => (
                <div key={item} className="flex gap-2 text-sm text-muted-foreground">
                  <span className="mt-2 h-1.5 w-1.5 rounded-full bg-primary/75" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="space-y-6 rounded-[32px] border border-border/70 bg-background/70 p-5 shadow-glow backdrop-blur sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
