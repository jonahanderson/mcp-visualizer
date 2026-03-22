"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Database,
  GraduationCap,
  MessageSquare,
  Shield,
  Sparkles,
  Terminal,
  Wrench,
  Zap,
} from "lucide-react";

import { Callout } from "@/components/shared/callout";
import { Panel } from "@/components/shared/panel";
import { PRODUCT_OUTCOMES, WHAT_IS_STANDARD } from "@/lib/education/content";
import { useExplorer } from "@/lib/store/explorer-context";
import { formatTimestamp } from "@/lib/utils";

const features = [
  {
    icon: Wrench,
    title: "Inspect Tools",
    desc: "See every tool the server exposes, with schemas, example payloads, and risk levels.",
  },
  {
    icon: Database,
    title: "Browse Resources",
    desc: "Explore URI-based context and understand why agents often read before acting.",
  },
  {
    icon: MessageSquare,
    title: "View Prompts",
    desc: "Discover reusable prompt templates, their arguments, and where they fit in the workflow.",
  },
  {
    icon: Terminal,
    title: "Raw Inspector",
    desc: "See the actual JSON-RPC messages flowing between client and server.",
  },
  {
    icon: GraduationCap,
    title: "Learn As You Go",
    desc: "Every screen explains what the concept means in MCP and why an agent would care.",
  },
  {
    icon: Shield,
    title: "Understand Risk",
    desc: "Compare read-only context gathering with tools that may change state or trigger actions.",
  },
];

const agentFlow = [
  "Connect and initialize so the client learns the server's capabilities.",
  "List tools, resources, and prompts rather than assuming they exist.",
  "Read descriptions and schemas before deciding what to inspect or call.",
  "Use context first when the request is ambiguous, then call the smallest matching tool.",
];

export function LandingPage() {
  const router = useRouter();
  const { connectToServer, loadDemo, history, isConnecting, lastError, restoreSnapshot } =
    useExplorer();
  const [url, setUrl] = useState("https://mcp.acme.dev/v1");

  return (
    <div className="min-h-screen">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-100 via-background to-background dark:from-blue-950/30" />
        <div className="relative mx-auto max-w-5xl px-6 pb-24 pt-20 md:pb-32 md:pt-28">
          <div className="text-center">
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-primary/10 bg-primary/5 px-3 py-1.5 text-sm text-muted-foreground">
              <Zap className="h-3.5 w-3.5" />
              <span>Interactive MCP learning tool</span>
            </div>

            <h1
              className="mx-auto mb-6 max-w-3xl tracking-tight text-foreground"
              style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)", lineHeight: 1.1 }}
            >
              Explore and understand
              <br />
              <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                MCP servers
              </span>
            </h1>

            <p className="mx-auto mb-12 max-w-2xl text-muted-foreground" style={{ fontSize: "1.125rem" }}>
              Paste a remote MCP server URL to inspect its capabilities, visualize tools and resources,
              and learn how AI agents interact with it step by step. The app assumes MCP is JSON-RPC based,
              not a simple REST explorer.
            </p>

            <form
              onSubmit={async (event) => {
                event.preventDefault();
                const result = await connectToServer(url);
                if (result.ok) {
                  router.push("/server");
                }
              }}
              className="mx-auto max-w-xl"
            >
              <div className="flex gap-2 rounded-2xl border border-border bg-card p-2 shadow-lg shadow-black/5">
                <input
                  type="text"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://mcp.example.com/v1"
                  className="min-w-0 flex-1 bg-transparent px-4 py-3 text-foreground outline-none placeholder:text-muted-foreground/50"
                />
                <button
                  type="submit"
                  disabled={isConnecting}
                  className="flex shrink-0 items-center gap-2 rounded-xl bg-primary px-6 py-3 text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  <span className="hidden sm:inline">
                    {isConnecting ? "Connecting" : "Connect"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-sm text-muted-foreground">
                <span>
                  Try:{" "}
                  <button
                    type="button"
                    onClick={() => setUrl("https://mcp.acme.dev/v1")}
                    className="text-blue-600 hover:underline"
                  >
                    mcp.acme.dev/v1
                  </button>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    const result = await loadDemo();
                    if (result.ok) {
                      router.push("/server");
                    }
                  }}
                  className="rounded-lg bg-accent px-3 py-1.5 text-foreground transition-colors hover:bg-accent/80"
                >
                  Open demo server
                </button>
              </div>
            </form>

            {lastError ? (
              <div className="mx-auto mt-6 max-w-2xl text-left">
                <Callout title={lastError.title} variant="warning">
                  <p>{lastError.message}</p>
                  <p className="mt-2">
                    Likely cause: {lastError.likelyCause}
                    <br />
                    Suggested next step: {lastError.nextStep}
                  </p>
                </Callout>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 pb-12">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-border bg-card p-5 transition-shadow hover:shadow-md hover:shadow-black/5"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-accent">
                <feature.icon className="h-5 w-5 text-foreground" />
              </div>
              <h3 className="mb-1 text-foreground">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 pb-24">
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <h2 className="text-lg text-foreground">What an agent usually does</h2>
            </div>
            <div className="space-y-3">
              {agentFlow.map((step, index) => (
                <div key={step} className="rounded-xl bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                  <span className="mr-2 font-medium text-foreground">{index + 1}.</span>
                  {step}
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-blue-600" />
              <h2 className="text-lg text-foreground">Standard MCP behavior</h2>
            </div>
            <div className="space-y-3">
              {WHAT_IS_STANDARD.slice(0, 4).map((item) => (
                <p key={item} className="rounded-xl bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                  {item}
                </p>
              ))}
            </div>
          </Panel>

          <Panel className="p-6">
            <h2 className="mb-4 text-lg text-foreground">Usual product outcomes</h2>
            <div className="space-y-3">
              {PRODUCT_OUTCOMES.map((item) => (
                <p key={item} className="rounded-xl bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                  {item}
                </p>
              ))}
            </div>
          </Panel>

          {history.length > 0 ? (
            <Panel className="p-6">
              <h2 className="mb-4 text-lg text-foreground">Recent inspected servers</h2>
              <div className="space-y-3">
                {history.slice(0, 3).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      restoreSnapshot(item.id);
                      router.push("/server");
                    }}
                    className="block w-full rounded-xl border border-border bg-card px-4 py-3 text-left transition-shadow hover:shadow-sm"
                  >
                    <p className="text-sm text-foreground">{item.server.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{item.sourceUrl}</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {item.tools.length} tools, {item.resources.length} resources, {item.prompts.length} prompts
                      {" • "}
                      {formatTimestamp(item.inspectedAt)}
                    </p>
                  </button>
                ))}
              </div>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
