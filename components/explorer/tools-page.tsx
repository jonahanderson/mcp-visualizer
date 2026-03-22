"use client";

import * as React from "react";
import { Search, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useInspection } from "@/hooks/use-inspection";
import { useDeferredValue } from "react";

import {
  EmptyTargetState,
  InspectionAlerts,
  JsonViewer,
  LoadingInspection,
  PageHeader,
  SectionExplainer,
  useTargetUrl,
} from "./shared";

const RISK_TONE = {
  low: "success",
  medium: "warning",
  high: "danger",
} as const;

export function ToolsPage() {
  const targetUrl = useTargetUrl();
  const { data, loading } = useInspection(targetUrl);
  const [query, setQuery] = React.useState("");
  const deferredQuery = useDeferredValue(query);

  const filteredTools = React.useMemo(() => {
    if (!data) {
      return [];
    }

    const needle = deferredQuery.trim().toLowerCase();
    return data.tools.filter((tool) => {
      if (!needle) {
        return true;
      }
      return `${tool.name} ${tool.title} ${tool.description}`.toLowerCase().includes(needle);
    });
  }, [data, deferredQuery]);

  const [selectedName, setSelectedName] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!selectedName && filteredTools[0]) {
      setSelectedName(filteredTools[0].name);
    }
  }, [filteredTools, selectedName]);

  const selectedTool = filteredTools.find((tool) => tool.name === selectedName) ?? filteredTools[0];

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
        eyebrow="Tools"
        title="Action surface"
        description="Inspect the tools a server exposes, compare their schemas, and see how an agent would decide whether a tool fits the user's request."
      />

      <InspectionAlerts inspection={data} />

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <SectionExplainer
          title="How agents select tools"
          icon={<Sparkles className="h-5 w-5" />}
          body={data.education.tools}
          bullets={[
            "The model compares the user's request against tool names and descriptions.",
            "It uses the input schema to judge whether it can fill the required fields safely.",
            "Risk hints and wording help the agent distinguish read-only tools from potentially state-changing ones.",
          ]}
        />

        <Card>
          <div className="space-y-3">
            <CardTitle className="text-lg">Search tools</CardTitle>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name, description, or purpose"
                className="pl-10"
              />
            </div>
            <CardDescription>
              {filteredTools.length} of {data.tools.length} tools visible.
            </CardDescription>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-3">
          {filteredTools.length === 0 ? (
            <Card>
              <CardTitle>No matching tools</CardTitle>
              <CardDescription>
                Try a broader search term or inspect a server with tool support.
              </CardDescription>
            </Card>
          ) : (
            filteredTools.map((tool) => (
              <button
                key={tool.name}
                onClick={() => setSelectedName(tool.name)}
                className={`w-full rounded-2xl border p-5 text-left transition ${
                  selectedTool?.name === tool.name
                    ? "border-primary bg-primary/8"
                    : "border-border bg-card/70 hover:bg-accent/55"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={RISK_TONE[tool.risk]}>{tool.risk} risk</Badge>
                  <Badge tone="neutral">{tool.schemaSummary.length} fields</Badge>
                </div>
                <div className="mt-3 space-y-1">
                  <div className="text-lg font-medium text-foreground">{tool.title}</div>
                  <div className="font-mono text-xs text-primary">{tool.name}</div>
                  <p className="pt-1 text-sm leading-6 text-muted-foreground">
                    {tool.description}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>

        {selectedTool ? (
          <Card className="space-y-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={RISK_TONE[selectedTool.risk]}>{selectedTool.risk} risk</Badge>
                <Badge tone="accent">{selectedTool.name}</Badge>
              </div>
              <div className="space-y-2">
                <CardTitle>{selectedTool.title}</CardTitle>
                <CardDescription>{selectedTool.description}</CardDescription>
              </div>
              <p className="text-sm leading-7 text-muted-foreground">
                {selectedTool.whyAgentsUseIt}
              </p>
            </div>

            <div className="space-y-3">
              <CardTitle className="text-lg">Input schema summary</CardTitle>
              <div className="space-y-2">
                {selectedTool.schemaSummary.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No structured input fields were advertised.
                  </p>
                ) : (
                  selectedTool.schemaSummary.map((field) => (
                    <div
                      key={field.name}
                      className="rounded-2xl border border-border/70 bg-background/60 p-3"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm text-foreground">{field.name}</span>
                        <Badge tone="neutral">{field.type}</Badge>
                        {field.required ? <Badge tone="warning">required</Badge> : null}
                      </div>
                      {field.description ? (
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {field.description}
                        </p>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="grid gap-4">
              <div>
                <CardTitle className="mb-3 text-lg">Example agent reasoning path</CardTitle>
                <div className="space-y-2 text-sm leading-7 text-muted-foreground">
                  {selectedTool.example.reasoning.map((step) => (
                    <div key={step} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 rounded-full bg-primary/75" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <CardTitle className="mb-3 text-lg">Example request payload</CardTitle>
                <JsonViewer value={selectedTool.example.request} />
              </div>
              <div>
                <CardTitle className="mb-3 text-lg">Example response payload</CardTitle>
                <JsonViewer value={selectedTool.example.response} />
              </div>
              <div>
                <CardTitle className="mb-3 text-lg">Raw advertised JSON</CardTitle>
                <JsonViewer value={selectedTool.raw} />
              </div>
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
