"use client";

import { RefreshCcw, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { useInspection } from "@/hooks/use-inspection";

import {
  CapabilityGraph,
  ConnectionSummary,
  EmptyTargetState,
  InspectionAlerts,
  LoadingInspection,
  PageHeader,
  SectionExplainer,
  StatCard,
  useTargetUrl,
} from "./shared";

export function OverviewPage() {
  const targetUrl = useTargetUrl();
  const { data, loading, error, refresh } = useInspection(targetUrl);

  if (!targetUrl) {
    return <EmptyTargetState />;
  }

  if (loading && !data) {
    return <LoadingInspection />;
  }

  if (!data) {
    return (
      <Card className="border-danger/30 bg-danger/8">
        <CardTitle>Could not load inspection data</CardTitle>
        <CardDescription>{error ?? "No data returned."}</CardDescription>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Server overview"
        title={data.server.title ?? data.server.name}
        description="This page shows the handshake outcome, transport details, capability surfaces, and the first things an agent would inspect before it decides what to do next."
        actions={
          <Button variant="outline" onClick={() => void refresh()}>
            <RefreshCcw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      <InspectionAlerts inspection={data} />

      <SectionExplainer
        title="What an agent sees first"
        icon={<Sparkles className="h-5 w-5" />}
        body={data.education.overview}
        bullets={data.education.lifecycle}
      />

      <ConnectionSummary inspection={data} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Tools"
          value={data.tools.length}
          helper="Callable actions the agent can consider."
          tone="accent"
        />
        <StatCard
          label="Resources"
          value={data.resources.length}
          helper="Direct read-oriented context surfaces."
          tone="success"
        />
        <StatCard
          label="Templates"
          value={data.resourceTemplates.length}
          helper="Parameterized resource URI patterns."
          tone="neutral"
        />
        <StatCard
          label="Prompts"
          value={data.prompts.length}
          helper="Reusable prompt templates from the server."
          tone="warning"
        />
      </div>

      <CapabilityGraph inspection={data} />

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <div className="space-y-4">
            <CardTitle>Capability summary</CardTitle>
            <CardDescription>
              Capability negotiation tells the client which MCP features are safe to
              rely on before it makes assumptions.
            </CardDescription>
            <div className="grid gap-3 sm:grid-cols-2">
              {data.capabilities.map((capability) => (
                <div
                  key={capability.key}
                  className="rounded-2xl border border-border/70 bg-background/60 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {capability.key}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        capability.supported
                          ? "bg-success/15 text-success"
                          : "bg-foreground/8 text-muted-foreground"
                      }`}
                    >
                      {capability.supported ? "supported" : "not advertised"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {capability.description}
                  </p>
                  <p className="mt-3 text-sm leading-6 text-foreground">
                    Why it matters:{" "}
                    <span className="text-muted-foreground">{capability.whyItMatters}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <div className="space-y-4">
            <CardTitle>Server instructions</CardTitle>
            <CardDescription>
              Some servers return high-level instructions during initialize to guide
              the client's behavior.
            </CardDescription>
            <div className="rounded-2xl border border-border/70 bg-background/55 p-4 text-sm leading-7 text-muted-foreground">
              {data.server.instructions ??
                "This server did not publish extra instructions during initialize."}
            </div>
            <CardTitle className="pt-2 text-lg">Transport notes</CardTitle>
            <div className="space-y-2 text-sm leading-7 text-muted-foreground">
              {data.transport.notes.map((note) => (
                <div key={note} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 rounded-full bg-primary/75" />
                  <span>{note}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
