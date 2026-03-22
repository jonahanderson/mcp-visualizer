"use client";

import * as React from "react";
import { Braces, Eye } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { useInspection } from "@/hooks/use-inspection";
import type { TraceEvent } from "@/types/mcp";

import {
  EmptyTargetState,
  InspectionAlerts,
  JsonViewer,
  LoadingInspection,
  PageHeader,
  TraceTimeline,
  useTargetUrl,
} from "./shared";

export function InspectorPage() {
  const targetUrl = useTargetUrl();
  const { data, loading } = useInspection(targetUrl);
  const [mode, setMode] = React.useState<"friendly" | "raw">("friendly");
  const [selected, setSelected] = React.useState<TraceEvent | null>(null);

  React.useEffect(() => {
    if (data?.trace[0] && !selected) {
      setSelected(data.trace[0]);
    }
  }, [data, selected]);

  if (!targetUrl) {
    return <EmptyTargetState />;
  }

  if (loading && !data) {
    return <LoadingInspection />;
  }

  if (!data) {
    return <EmptyTargetState />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inspector"
        title="Trace the JSON-RPC lifecycle"
        description="This screen shows the request and response timeline so you can inspect the handshake the same way a protocol debugger would."
      />

      <InspectionAlerts inspection={data} />

      <div className="flex flex-wrap gap-2">
        <Button
          variant={mode === "friendly" ? "primary" : "outline"}
          onClick={() => setMode("friendly")}
        >
          <Eye className="h-4 w-4" />
          Friendly view
        </Button>
        <Button
          variant={mode === "raw" ? "primary" : "outline"}
          onClick={() => setMode("raw")}
        >
          <Braces className="h-4 w-4" />
          Raw JSON
        </Button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.88fr_1.12fr]">
        <Card>
          <div className="space-y-4">
            <CardTitle>Event log</CardTitle>
            <CardDescription>
              Each event represents a concrete part of the MCP conversation.
            </CardDescription>
            <TraceTimeline
              trace={data.trace}
              selectedId={selected?.id}
              onSelect={setSelected}
            />
          </div>
        </Card>

        <Card>
          {selected ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <CardTitle>{selected.label}</CardTitle>
                <CardDescription>{selected.explanation}</CardDescription>
              </div>
              {mode === "friendly" ? (
                <div className="space-y-4 text-sm leading-7 text-muted-foreground">
                  <p>
                    Direction: <span className="text-foreground">{selected.direction}</span>
                  </p>
                  <p>
                    Method: <span className="text-foreground">{selected.method ?? "n/a"}</span>
                  </p>
                  <p>
                    Transport: <span className="text-foreground">{selected.transport}</span>
                  </p>
                  <p>
                    Status: <span className="text-foreground">{selected.status}</span>
                  </p>
                  {selected.durationMs ? (
                    <p>
                      Duration: <span className="text-foreground">{selected.durationMs} ms</span>
                    </p>
                  ) : null}
                  <p>
                    Why it matters:{" "}
                    <span className="text-foreground">
                      This event is part of the discover-and-inspect loop. Agents depend
                      on these definitions rather than guessing what the server can do.
                    </span>
                  </p>
                </div>
              ) : (
                <JsonViewer value={selected.payload} />
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <CardTitle>No trace event selected</CardTitle>
              <CardDescription>Pick an event from the timeline to inspect it.</CardDescription>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
