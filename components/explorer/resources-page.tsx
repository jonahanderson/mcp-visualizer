"use client";

import * as React from "react";
import { BookOpenText, Search } from "lucide-react";
import { useDeferredValue } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useInspection } from "@/hooks/use-inspection";

import {
  EmptyTargetState,
  InspectionAlerts,
  JsonViewer,
  LoadingInspection,
  PageHeader,
  SectionExplainer,
  useTargetUrl,
} from "./shared";

export function ResourcesPage() {
  const targetUrl = useTargetUrl();
  const { data, loading } = useInspection(targetUrl);
  const [mode, setMode] = React.useState<"resources" | "templates">("resources");
  const [query, setQuery] = React.useState("");
  const deferredQuery = useDeferredValue(query);

  const items = React.useMemo(() => {
    if (!data) {
      return [];
    }

    const needle = deferredQuery.trim().toLowerCase();

    if (mode === "resources") {
      return data.resources.filter((item) => {
        if (!needle) {
          return true;
        }

        return `${item.name} ${item.title} ${item.uri} ${item.description}`
          .toLowerCase()
          .includes(needle);
      });
    }

    return data.resourceTemplates.filter((item) => {
      if (!needle) {
        return true;
      }

      return `${item.name} ${item.title} ${item.uriTemplate} ${item.description}`
        .toLowerCase()
        .includes(needle);
    });
  }, [data, deferredQuery, mode]);

  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (items[0]) {
      setSelectedId((current) => current ?? items[0].name);
    }
  }, [items]);

  const selected = items.find((item) => item.name === selectedId) ?? items[0];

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
        eyebrow="Resources"
        title="Context surface"
        description="Resources give agents grounded data to read before they answer or before they decide whether to use a tool. Templates show how dynamic resource URIs can be constructed."
      />

      <InspectionAlerts inspection={data} />

      <div className="grid gap-4 xl:grid-cols-[1.08fr_0.92fr]">
        <SectionExplainer
          title="Why resources matter"
          icon={<BookOpenText className="h-5 w-5" />}
          body={data.education.resources}
          bullets={[
            "Resources are usually safer than tools when the agent only needs context.",
            "Stable URIs make it clearer what fact source the model is reading.",
            "Resource templates help the model understand how to construct a valid URI for a specific target.",
          ]}
        />
        <Card>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button
                variant={mode === "resources" ? "primary" : "outline"}
                onClick={() => setMode("resources")}
              >
                Resources
              </Button>
              <Button
                variant={mode === "templates" ? "primary" : "outline"}
                onClick={() => setMode("templates")}
              >
                Templates
              </Button>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search ${mode}`}
                className="pl-10"
              />
            </div>
            <CardDescription>
              {items.length} {mode} visible.
            </CardDescription>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-3">
          {items.length === 0 ? (
            <Card>
              <CardTitle>No items found</CardTitle>
              <CardDescription>
                This server may not advertise {mode}, or the current search is too
                narrow.
              </CardDescription>
            </Card>
          ) : (
            items.map((item) => {
              const subtitle = "uri" in item ? item.uri : item.uriTemplate;
              return (
                <button
                  key={item.name}
                  onClick={() => setSelectedId(item.name)}
                  className={`w-full rounded-2xl border p-5 text-left transition ${
                    selected?.name === item.name
                      ? "border-primary bg-primary/8"
                      : "border-border bg-card/70 hover:bg-accent/55"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="success">{item.category}</Badge>
                    {item.mimeType ? <Badge tone="neutral">{item.mimeType}</Badge> : null}
                  </div>
                  <div className="mt-3 space-y-1">
                    <div className="text-lg font-medium text-foreground">{item.title}</div>
                    <div className="break-all font-mono text-xs text-primary">{subtitle}</div>
                    <p className="pt-1 text-sm leading-6 text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {selected ? (
          <Card className="space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="success">{selected.category}</Badge>
                {selected.mimeType ? <Badge tone="neutral">{selected.mimeType}</Badge> : null}
              </div>
              <CardTitle>{selected.title}</CardTitle>
              <CardDescription>{selected.description}</CardDescription>
              <p className="text-sm leading-7 text-muted-foreground">
                {selected.whyAgentsUseIt}
              </p>
            </div>

            <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
              <div className="text-sm font-medium text-foreground">
                {"uri" in selected ? "Resource URI" : "URI template"}
              </div>
              <div className="mt-2 break-all font-mono text-xs text-primary">
                {"uri" in selected ? selected.uri : selected.uriTemplate}
              </div>
            </div>

            <div className="grid gap-4">
              <div>
                <CardTitle className="mb-3 text-lg">Example request payload</CardTitle>
                <JsonViewer value={selected.example.request} />
              </div>
              <div>
                <CardTitle className="mb-3 text-lg">Example response payload</CardTitle>
                <JsonViewer value={selected.example.response} />
              </div>
              <div>
                <CardTitle className="mb-3 text-lg">Preview support</CardTitle>
                <CardDescription>
                  MCP Explorer v1 shows an example preview derived from the resource
                  metadata. A future version can add live resource reads behind explicit
                  user actions.
                </CardDescription>
              </div>
              <div>
                <CardTitle className="mb-3 text-lg">Raw advertised JSON</CardTitle>
                <JsonViewer value={selected.raw} />
              </div>
            </div>
          </Card>
        ) : null}
      </div>

      <Card>
        <div className="space-y-4">
          <CardTitle>Tools vs resources</CardTitle>
          <CardDescription>
            This quick comparison is here to help beginners separate action-taking from
            context-gathering.
          </CardDescription>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="pb-3 pr-4 font-medium">Concept</th>
                  <th className="pb-3 pr-4 font-medium">Tools</th>
                  <th className="pb-3 font-medium">Resources</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                <tr>
                  <td className="py-3 pr-4 font-medium text-foreground">Primary job</td>
                  <td className="py-3 pr-4 text-muted-foreground">Take action or run a query</td>
                  <td className="py-3 text-muted-foreground">Provide context by URI</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-foreground">How selected</td>
                  <td className="py-3 pr-4 text-muted-foreground">By description and input schema fit</td>
                  <td className="py-3 text-muted-foreground">By whether the agent needs grounded data first</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-foreground">Typical call</td>
                  <td className="py-3 pr-4 text-muted-foreground"><code>tools/call</code></td>
                  <td className="py-3 text-muted-foreground"><code>resources/read</code></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </Card>
    </div>
  );
}
