"use client";

import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { Callout } from "@/components/shared/callout";
import { JsonViewer } from "@/components/shared/json-viewer";
import { NotConnectedState, PageLoadingState } from "@/components/explorer/common";
import { useExplorer } from "@/lib/store/explorer-context";

export function InspectorPage() {
  const { snapshot, isHydrated } = useExplorer();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<"raw" | "friendly">("friendly");

  const selected = useMemo(() => {
    if (!snapshot) return null;
    return snapshot.trace.find((event) => event.id === selectedId) ?? snapshot.trace[0] ?? null;
  }, [selectedId, snapshot]);

  if (!isHydrated) {
    return <PageLoadingState title="Inspector" />;
  }

  if (!snapshot) {
    return (
      <NotConnectedState
        title="No trace to inspect yet"
        description="Connect to a server first so the app can show the JSON-RPC request and response flow that powers the explorer."
      />
    );
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col lg:h-screen lg:flex-row">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="p-6 pb-0 md:p-8 md:pb-0">
          <h1 className="mb-1 text-foreground">Inspector</h1>
          <p className="mb-6 text-muted-foreground">JSON-RPC message trace</p>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto px-6 pb-6 md:px-8">
          {snapshot.trace.map((event) => {
            const outgoing = event.direction === "outgoing";

            return (
              <button
                key={event.id}
                onClick={() => setSelectedId(event.id === selectedId ? null : event.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  selected?.id === event.id
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:border-primary/30"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                      outgoing ? "bg-blue-100 dark:bg-blue-500/10" : "bg-green-100 dark:bg-green-500/10"
                    }`}
                  >
                    {outgoing ? (
                      <ArrowUpRight className="h-4 w-4 text-blue-600 dark:text-blue-300" />
                    ) : (
                      <ArrowDownLeft className="h-4 w-4 text-green-600 dark:text-green-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm text-foreground">{event.method}</span>
                      <span
                        className={`rounded px-2 py-0.5 text-xs ${
                          outgoing
                            ? "bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                            : "bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-300"
                        }`}
                      >
                        {event.type}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                      {new Date(event.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col border-t border-border bg-card lg:w-[480px] lg:border-l lg:border-t-0">
        {selected ? (
          <>
            <div className="border-b border-border p-6">
              <div className="mb-4 flex gap-2">
                <button
                  onClick={() => setTab("friendly")}
                  className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                    tab === "friendly"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent"
                  }`}
                >
                  Explained
                </button>
                <button
                  onClick={() => setTab("raw")}
                  className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                    tab === "raw"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent"
                  }`}
                >
                  Raw JSON
                </button>
              </div>
              <h3 className="font-mono text-foreground">{selected.method}</h3>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              {tab === "raw" ? (
                <JsonViewer value={selected.payload} />
              ) : (
                <>
                  <div>
                    <p className="mb-1 text-sm text-muted-foreground">Direction</p>
                    <p className="capitalize text-foreground">{selected.direction}</p>
                  </div>
                  <div>
                    <p className="mb-1 text-sm text-muted-foreground">Type</p>
                    <p className="capitalize text-foreground">{selected.type}</p>
                  </div>
                  <div>
                    <p className="mb-1 text-sm text-muted-foreground">What this means</p>
                    <p className="text-foreground">{selected.summary}</p>
                  </div>
                  <Callout title="Why this matters">
                    <p>
                      A trustworthy MCP product shows the protocol layer when something is surprising. The event log helps you tell the difference between a UI problem and a real server behavior.
                    </p>
                  </Callout>
                </>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-center">
            <div>
              <p className="mb-4 text-muted-foreground">Select a message to inspect</p>
              <Callout title="The JSON-RPC protocol">
                <p>
                  MCP uses JSON-RPC 2.0 for communication. Every interaction is a request, response, or notification with method names, parameters, and IDs.
                </p>
              </Callout>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
