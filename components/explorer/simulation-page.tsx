"use client";

import * as React from "react";
import { BrainCircuit } from "lucide-react";
import { useDeferredValue } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useInspection } from "@/hooks/use-inspection";
import { simulateIntent } from "@/lib/simulation";

import {
  EmptyTargetState,
  InspectionAlerts,
  LoadingInspection,
  PageHeader,
  SectionExplainer,
  useTargetUrl,
} from "./shared";

export function SimulationPage() {
  const targetUrl = useTargetUrl();
  const { data, loading } = useInspection(targetUrl);
  const [request, setRequest] = React.useState(
    "Summarize the next three days of weather for Boston and tell me whether there are any regional alerts.",
  );
  const deferredRequest = useDeferredValue(request);

  if (!targetUrl) {
    return <EmptyTargetState />;
  }

  if (loading && !data) {
    return <LoadingInspection />;
  }

  if (!data) {
    return <EmptyTargetState />;
  }

  const result = simulateIntent(deferredRequest, data);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Simulation"
        title="Why an agent might choose these capabilities"
        description="Enter a natural-language request and compare which tools, resources, or prompts look relevant. The explorer explains its reasoning and clearly signals uncertainty."
      />

      <InspectionAlerts inspection={data} />

      <SectionExplainer
        title="How to read this"
        icon={<BrainCircuit className="h-5 w-5" />}
        body="This mode does not claim certainty. It highlights likely candidates based on names, descriptions, and schemas so you can see how capability selection might work in practice."
      />

      <Card>
        <div className="space-y-3">
          <CardTitle>Natural-language request</CardTitle>
          <Textarea
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            placeholder="Ask for something the connected server might help with"
          />
          <CardDescription>{result.uncertainty}</CardDescription>
        </div>
      </Card>

      <Card>
        <div className="space-y-4">
          <CardTitle>Simulation result</CardTitle>
          <CardDescription>{result.summary}</CardDescription>
          <div className="space-y-3">
            {result.matches.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                No strong heuristic matches were found for this request.
              </div>
            ) : (
              result.matches.map((match) => (
                <div
                  key={match.id}
                  className="rounded-2xl border border-border/70 bg-background/60 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="accent">{match.type}</Badge>
                    <Badge
                      tone={
                        match.confidence === "high"
                          ? "success"
                          : match.confidence === "medium"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {match.confidence} confidence
                    </Badge>
                    <Badge tone="neutral">score {match.score}</Badge>
                  </div>
                  <div className="mt-3 space-y-1">
                    <div className="text-lg font-medium text-foreground">{match.title}</div>
                    <div className="font-mono text-xs text-primary">{match.name}</div>
                    <p className="pt-1 text-sm leading-6 text-muted-foreground">
                      {match.rationale}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
