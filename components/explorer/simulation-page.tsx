"use client";

import { useMemo, useState } from "react";
import { Bot, Sparkles } from "lucide-react";

import { Callout } from "@/components/shared/callout";
import { JsonViewer } from "@/components/shared/json-viewer";
import { Panel } from "@/components/shared/panel";
import { Textarea } from "@/components/shared/textarea";
import { ConfidenceBadge, NotConnectedState, PageLoadingState } from "@/components/explorer/common";
import { simulateAgentSelection } from "@/lib/education/simulator";
import { useExplorer } from "@/lib/store/explorer-context";

export function SimulationPage() {
  const { snapshot, isHydrated } = useExplorer();
  const [request, setRequest] = useState(
    "Summarize the handbook, then tell me whether I should create a support ticket.",
  );

  const simulation = useMemo(() => {
    if (!snapshot) return null;
    return simulateAgentSelection(request, snapshot);
  }, [request, snapshot]);

  if (!isHydrated) {
    return <PageLoadingState title="Simulation" />;
  }

  if (!snapshot) {
    return (
      <NotConnectedState
        title="No simulation context available yet"
        description="Connect to a server first so the app can rank tools, resources, and prompts against a natural-language request."
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6 md:p-10">
      <div>
        <h1 className="mb-1 text-foreground">Simulation</h1>
        <p className="text-muted-foreground">
          Type a natural-language request and see which tools, resources, or prompts seem relevant.
        </p>
      </div>

      <Panel className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <Bot className="h-4 w-4 text-blue-600" />
          <h2 className="text-foreground">Natural-language request</h2>
        </div>
        <Textarea value={request} onChange={(event) => setRequest(event.target.value)} />
        <div className="mt-4 flex flex-wrap gap-2">
          {snapshot.simulationExamples.map((example) => (
            <button
              key={example}
              onClick={() => setRequest(example)}
              className="rounded-lg bg-accent px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-accent/80"
            >
              {example}
            </button>
          ))}
        </div>
      </Panel>

      <Callout title="Confidence is not certainty" variant="warning">
        <p>
          This is a teaching aid. A real agent may inspect more context, ask a follow-up question, or avoid action entirely if the schema is not fully satisfied.
        </p>
      </Callout>

      <Panel className="p-6">
        <div className="mb-2 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <h2 className="text-foreground">Likely matches</h2>
        </div>
        <p className="mb-5 text-sm leading-7 text-muted-foreground">{simulation?.summary}</p>
        <div className="space-y-3">
          {simulation?.candidates.length ? (
            simulation.candidates.map((candidate) => (
              <div key={`${candidate.type}-${candidate.id}`} className="rounded-xl bg-muted/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-foreground">{candidate.label}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      {candidate.type}
                    </p>
                  </div>
                  <ConfidenceBadge confidence={candidate.confidence} />
                </div>
                <div className="mt-4 space-y-2">
                  {candidate.why.map((reason) => (
                    <p key={reason} className="text-sm text-muted-foreground">
                      {reason}
                    </p>
                  ))}
                </div>
                <Callout title="Why this is still only a hint" variant="tip" className="mt-4">
                  <p>{candidate.caution}</p>
                </Callout>
              </div>
            ))
          ) : (
            <Callout title="No strong match yet" variant="warning">
              <p>Try a more specific request. In a live product, this is often where the model asks a clarifying question.</p>
            </Callout>
          )}
        </div>
      </Panel>

      <Panel className="p-6">
        <h2 className="mb-4 text-foreground">Standard agent flow</h2>
        <div className="space-y-3">
          {simulation?.standardFlow.map((item) => (
            <p key={item} className="rounded-xl bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
              {item}
            </p>
          ))}
        </div>
      </Panel>

      <Panel className="p-6">
        <h2 className="mb-4 text-foreground">Step-by-step: how an agent may interact with this server</h2>
        <div className="space-y-3">
          {simulation?.walkthrough.map((step, index) => (
            <div key={step.id} className="rounded-xl bg-muted/40 p-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  {index + 1}
                </span>
                <p className="text-sm font-medium text-foreground">{step.title}</p>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{step.detail}</p>
              {step.payload ? (
                <div className="mt-4">
                  <JsonViewer value={step.payload} />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
