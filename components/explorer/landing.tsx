"use client";

import * as React from "react";
import { ArrowRight, BookOpen, Database, Sparkles, Wrench } from "lucide-react";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useServerHistory } from "@/hooks/use-server-history";
import { formatDate } from "@/lib/utils";

const SAMPLE_TARGETS = [
  {
    label: "Mock demo",
    value: "mock://weather-lab",
    helper: "Best for trying the tutorial flow immediately.",
  },
  {
    label: "Remote example",
    value: "https://example.com/mcp",
    helper: "Replace this with a real MCP Streamable HTTP endpoint.",
  },
] as const;

export function LandingPage() {
  const router = useRouter();
  const history = useServerHistory();
  const [targetUrl, setTargetUrl] = React.useState("mock://weather-lab");
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextTarget = targetUrl.trim();
    if (!nextTarget) {
      return;
    }

    startTransition(() => {
      router.push(`/explorer?target=${encodeURIComponent(nextTarget)}`);
    });
  }

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,rgba(28,99,255,0.16),transparent_38%),radial-gradient(circle_at_80%_20%,rgba(12,169,121,0.14),transparent_24%)]" />
      <div className="absolute inset-0 -z-10 bg-grid bg-[size:44px_44px] opacity-[0.14]" />
      <main className="mx-auto min-h-screen max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-[36px] border border-border/70 bg-background/78 p-6 shadow-glow backdrop-blur lg:p-10">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
            <section className="space-y-8">
              <div className="space-y-5">
                <Badge tone="accent">Educational MCP inspector</Badge>
                <div className="space-y-4">
                  <h1 className="max-w-4xl font-display text-5xl tracking-tight text-foreground sm:text-6xl">
                    MCP Explorer
                  </h1>
                  <p className="max-w-3xl text-lg leading-8 text-muted-foreground">
                    Paste a remote MCP server URL to inspect what it exposes, learn how
                    agents discover capabilities, and trace the JSON-RPC lifecycle step
                    by step.
                  </p>
                </div>
              </div>

              <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/10 via-background to-emerald-500/6">
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="space-y-2">
                    <label htmlFor="mcp-url" className="text-sm font-medium text-foreground">
                      Enter MCP server URL
                    </label>
                    <Input
                      id="mcp-url"
                      value={targetUrl}
                      onChange={(event) => setTargetUrl(event.target.value)}
                      placeholder="https://your-server.example.com/mcp"
                      autoComplete="off"
                    />
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button type="submit" size="lg" disabled={isPending}>
                      {isPending ? "Opening explorer..." : "Inspect Server"}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => setTargetUrl("mock://weather-lab")}
                    >
                      Try Mock Server
                    </Button>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {SAMPLE_TARGETS.map((sample) => (
                      <button
                        key={sample.value}
                        type="button"
                        onClick={() => setTargetUrl(sample.value)}
                        className="rounded-2xl border border-border/70 bg-background/75 p-4 text-left transition hover:bg-accent/55"
                      >
                        <div className="text-sm font-medium text-foreground">{sample.label}</div>
                        <div className="mt-1 break-all font-mono text-xs text-primary">
                          {sample.value}
                        </div>
                        <div className="mt-2 text-sm text-muted-foreground">{sample.helper}</div>
                      </button>
                    ))}
                  </div>
                </form>
              </Card>

              <div className="grid gap-4 md:grid-cols-3">
                <FeatureCard
                  icon={<Wrench className="h-5 w-5" />}
                  title="Inspect definitions"
                  body="See tools, resources, prompts, schemas, and capability metadata in one normalized view."
                />
                <FeatureCard
                  icon={<BookOpen className="h-5 w-5" />}
                  title="Learn as you navigate"
                  body="Every screen explains what you are seeing in plain English, including how agents make choices."
                />
                <FeatureCard
                  icon={<Sparkles className="h-5 w-5" />}
                  title="Simulate agent choices"
                  body="Type a natural-language request and compare which MCP surfaces look relevant and why."
                />
              </div>
            </section>

            <section className="space-y-6">
              <Card>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-2xl bg-primary/12 p-2 text-primary">
                      <Database className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle>What this app teaches</CardTitle>
                      <CardDescription>
                        The UI is organized around MCP concepts rather than assuming REST
                        endpoints like <code>/tools</code>.
                      </CardDescription>
                    </div>
                  </div>
                  <div className="space-y-3 text-sm leading-7 text-muted-foreground">
                    <p>
                      MCP servers speak JSON-RPC. A client connects, negotiates
                      capabilities, then lists or calls the things the server advertises.
                    </p>
                    <p>
                      MCP Explorer turns that protocol flow into a guided walkthrough so
                      a beginner can understand what an agent actually inspects before it
                      takes action.
                    </p>
                  </div>
                </div>
              </Card>

              <Card>
                <div className="space-y-4">
                  <CardTitle>Recent inspections</CardTitle>
                  <CardDescription>
                    Saved locally in your browser so you can reopen previous servers
                    quickly.
                  </CardDescription>
                  <div className="space-y-3">
                    {history.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                        No local history yet. Inspect a server to populate this list.
                      </div>
                    ) : (
                      history.map((item) => (
                        <button
                          key={`${item.targetUrl}-${item.inspectedAt}`}
                          type="button"
                          onClick={() =>
                            router.push(`/explorer?target=${encodeURIComponent(item.targetUrl)}`)
                          }
                          className="w-full rounded-2xl border border-border/70 bg-background/60 p-4 text-left transition hover:bg-accent/55"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="font-medium text-foreground">
                                {item.title ?? item.name}
                              </div>
                              <div className="truncate text-sm text-muted-foreground">
                                {item.targetUrl}
                              </div>
                            </div>
                            <Badge tone={item.status === "ok" ? "success" : "warning"}>
                              {item.status}
                            </Badge>
                          </div>
                          <div className="mt-2 text-xs text-muted-foreground">
                            {formatDate(item.inspectedAt)}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </Card>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <Card className="p-5">
      <div className="space-y-3">
        <div className="inline-flex rounded-2xl bg-primary/12 p-2 text-primary">{icon}</div>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{body}</CardDescription>
      </div>
    </Card>
  );
}
