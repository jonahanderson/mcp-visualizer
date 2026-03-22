"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Code2,
  Database,
  GraduationCap,
  Home,
  LayoutList,
  Menu,
  Server,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useState } from "react";

import { ThemeToggle } from "@/components/shared/theme-toggle";
import { useExplorer } from "@/lib/store/explorer-context";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/server", label: "Server", icon: Server },
  { href: "/tools", label: "Tools", icon: Wrench },
  { href: "/resources", label: "Resources", icon: Database },
  { href: "/prompts", label: "Prompts", icon: LayoutList },
  { href: "/inspector", label: "Inspector", icon: Code2 },
  { href: "/teach-me", label: "Teach Me", icon: GraduationCap },
  { href: "/simulation", label: "Simulation", icon: Bot },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { snapshot } = useExplorer();
  const isLanding = pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        {!isLanding && (
          <>
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-card md:flex md:flex-col">
              <div className="border-b border-border p-5">
                <Link href="/" className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Zap className="h-4 w-4" />
                  </div>
                  <span className="tracking-tight text-foreground">MCP Explorer</span>
                </Link>
              </div>

              <nav className="flex-1 space-y-1 p-3">
                {navItems.slice(1).map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="space-y-3 border-t border-border p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <div
                    className={cn(
                      "h-2 w-2 rounded-full",
                      snapshot ? "bg-green-500" : "bg-muted-foreground/40",
                    )}
                  />
                  <span>{snapshot ? "Connected to server" : "No active session"}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-xs text-muted-foreground">
                    {snapshot?.server.name ?? "Use demo or connect"}
                  </p>
                  <ThemeToggle />
                </div>
              </div>
            </aside>

            <div className="fixed left-0 right-0 top-0 z-40 flex items-center justify-between border-b border-border bg-card px-4 py-3 md:hidden">
              <Link href="/" className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Zap className="h-3.5 w-3.5" />
                </div>
                <span className="tracking-tight text-foreground">MCP Explorer</span>
              </Link>
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <button
                  onClick={() => setMobileOpen((value) => !value)}
                  className="p-1 text-foreground"
                  aria-label="Toggle navigation"
                >
                  {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {mobileOpen && (
              <div
                className="fixed inset-0 z-30 bg-black/50 md:hidden"
                onClick={() => setMobileOpen(false)}
              >
                <div
                  className="h-full w-64 bg-card p-4 pt-16"
                  onClick={(event) => event.stopPropagation()}
                >
                  <nav className="space-y-1">
                    {navItems.slice(1).map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.href;

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          className={cn(
                            "flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors",
                            active
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:bg-accent hover:text-foreground",
                          )}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </nav>
                </div>
              </div>
            )}
          </>
        )}

        <main className={cn("flex-1", !isLanding && "mt-14 md:ml-64 md:mt-0")}>
          {isLanding ? (
            <div className="flex justify-end px-6 pt-5 md:px-8">
              <ThemeToggle />
            </div>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
