"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronRight, Search, X } from "lucide-react";

import { Callout } from "@/components/shared/callout";
import { JsonViewer } from "@/components/shared/json-viewer";
import { NotConnectedState, PageLoadingState, RiskBadge } from "@/components/explorer/common";
import { useExplorer } from "@/lib/store/explorer-context";

export function ToolsPage() {
  const { snapshot, isHydrated } = useExplorer();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!snapshot?.tools.length) return;
    setSelectedId((current) => current ?? snapshot.tools[0]?.id ?? null);
  }, [snapshot]);

  const filtered = useMemo(() => {
    if (!snapshot) return [];

    return snapshot.tools.filter(
      (tool) =>
        tool.name.toLowerCase().includes(search.toLowerCase()) ||
        tool.description.toLowerCase().includes(search.toLowerCase()),
    );
  }, [search, snapshot]);

  const selected =
    snapshot?.tools.find((tool) => tool.id === selectedId) ?? filtered[0] ?? null;

  if (!isHydrated) {
    return <PageLoadingState title="Tools" />;
  }

  if (!snapshot) {
    return (
      <NotConnectedState
        title="No tool catalog available yet"
        description="Connect to an MCP server first so the app can list tool definitions and explain how an agent chooses between them."
      />
    );
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col md:h-screen md:flex-row">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="p-6 pb-0 md:p-8 md:pb-0">
          <h1 className="mb-1 text-foreground">Tools</h1>
          <p className="mb-6 text-muted-foreground">
            {snapshot.tools.length} tools exposed by this server
          </p>

          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tools..."
              className="w-full rounded-xl bg-input py-2.5 pl-10 pr-4 text-foreground outline-none placeholder:text-muted-foreground/50"
            />
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-6 pb-6 md:px-8">
          {filtered.map((tool) => (
            <button
              key={tool.id}
              onClick={() => setSelectedId(tool.id === selectedId ? null : tool.id)}
              className={`group w-full rounded-xl border p-4 text-left transition-colors ${
                selectedId === tool.id
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:border-primary/30"
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-foreground">{tool.name}</span>
                <div className="flex items-center gap-2">
                  <RiskBadge level={tool.riskLevel} />
                  <ChevronRight
                    className={`h-4 w-4 text-muted-foreground transition-transform ${
                      selectedId === tool.id ? "rotate-90" : ""
                    }`}
                  />
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{tool.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {tool.schemaSummary.slice(0, 4).map((item) => (
                  <span
                    key={item}
                    className="rounded bg-accent px-2 py-0.5 font-mono text-xs text-muted-foreground"
                  >
                    {item.split(" (")[0]}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
      </div>

      {selected ? (
        <div className="hidden w-[430px] flex-col overflow-y-auto border-l border-border bg-card lg:flex">
          <div className="flex items-center justify-between border-b border-border p-6">
            <h3 className="font-mono text-foreground">{selected.name}</h3>
            <button
              onClick={() => setSelectedId(null)}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-6 p-6">
            <div>
              <p className="mb-1 text-sm text-muted-foreground">Description</p>
              <p className="text-foreground">{selected.description}</p>
            </div>

            <div>
              <p className="mb-2 text-sm text-muted-foreground">What this means in MCP</p>
              <Callout title="Tools let agents take actions or query live systems.">
                <p>{selected.explanation.whyAgentCares}</p>
              </Callout>
            </div>

            <div>
              <p className="mb-2 text-sm text-muted-foreground">How an agent decides</p>
              <div className="space-y-2">
                {selected.exampleInvocation.reasoning.map((reason) => (
                  <p key={reason} className="rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">
                    {reason}
                  </p>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm text-muted-foreground">Input Schema</p>
              <JsonViewer value={selected.inputSchema} />
            </div>

            <div>
              <p className="mb-2 text-sm text-muted-foreground">Example Request</p>
              <JsonViewer value={selected.exampleInvocation.request} />
            </div>

            <div>
              <p className="mb-2 text-sm text-muted-foreground">Example Response</p>
              <JsonViewer value={selected.exampleInvocation.response} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
