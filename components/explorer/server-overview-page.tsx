"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  MessageSquare,
  Wrench,
  XCircle,
} from "lucide-react";

import { Callout } from "@/components/shared/callout";
import { Panel } from "@/components/shared/panel";
import { NotConnectedState, PageLoadingState } from "@/components/explorer/common";
import { simulateAgentSelection } from "@/lib/education/simulator";
import { useExplorer } from "@/lib/store/explorer-context";

export function ServerOverviewPage() {
  const { snapshot, isHydrated } = useExplorer();

  if (!isHydrated) {
    return <PageLoadingState title="Server Overview" />;
  }

  if (!snapshot) {
    return (
      <NotConnectedState
        title="No MCP session to inspect yet"
        description="Connect to a remote server or load the demo snapshot first, then come back here to see its capabilities and the usual agent entry point."
      />
    );
  }

  const summaryCards = [
    { label: "Tools", count: snapshot.tools.length, icon: Wrench, to: "/tools", color: "bg-blue-500" },
    { label: "Resources", count: snapshot.resources.length, icon: Database, to: "/resources", color: "bg-emerald-500" },
    { label: "Prompts", count: snapshot.prompts.length, icon: MessageSquare, to: "/prompts", color: "bg-violet-500" },
  ];
  const walkthrough = simulateAgentSelection(snapshot.simulationExamples[0], snapshot).walkthrough;

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6 md:p-10">
      <div>
        <h1 className="mb-1 text-foreground">Server Overview</h1>
        <p className="text-muted-foreground">Connected to {snapshot.sourceUrl}</p>
      </div>

      <Panel className="p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="h-3 w-3 rounded-full bg-green-500" />
          <span className="text-green-700 dark:text-green-400">
            {snapshot.usingMock ? "Demo session loaded" : "Connected"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          <div>
            <p className="mb-1 text-sm text-muted-foreground">Server Name</p>
            <p className="font-mono text-foreground">{snapshot.server.name}</p>
          </div>
          <div>
            <p className="mb-1 text-sm text-muted-foreground">Version</p>
            <p className="font-mono text-foreground">{snapshot.server.version}</p>
          </div>
          <div>
            <p className="mb-1 text-sm text-muted-foreground">Transport</p>
            <p className="font-mono text-sm text-foreground">{snapshot.server.transportLabel}</p>
          </div>
          <div>
            <p className="mb-1 text-sm text-muted-foreground">Protocol</p>
            <p className="font-mono text-foreground">{snapshot.server.protocolVersion}</p>
          </div>
        </div>
      </Panel>

      <div>
        <h2 className="mb-4 text-foreground">Capabilities</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {snapshot.server.capabilities.map((capability) => (
            <div
              key={capability.key}
              className={
                capability.supported
                  ? "rounded-xl border border-green-200 bg-green-50 p-4 text-center dark:border-green-500/20 dark:bg-green-500/10"
                  : "rounded-xl border border-border bg-muted/30 p-4 text-center"
              }
            >
              {capability.supported ? (
                <CheckCircle2 className="mx-auto mb-2 h-5 w-5 text-green-600" />
              ) : (
                <XCircle className="mx-auto mb-2 h-5 w-5 text-muted-foreground/40" />
              )}
              <p
                className={
                  capability.supported
                    ? "text-sm capitalize text-green-800 dark:text-green-300"
                    : "text-sm capitalize text-muted-foreground"
                }
              >
                {capability.key}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryCards.map((card) => (
          <Link
            key={card.label}
            href={card.to}
            className="group block rounded-2xl border border-border bg-card p-5 transition-shadow hover:shadow-md hover:shadow-black/5"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.color}`}>
                <card.icon className="h-5 w-5 text-white" />
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </div>
            <p className="mb-0.5 text-2xl text-foreground">{card.count}</p>
            <p className="text-sm text-muted-foreground">{card.label} available</p>
          </Link>
        ))}
      </div>

      <Callout title="What an agent sees first">
        <p>{snapshot.server.firstLook}</p>
      </Callout>

      <Panel className="p-6">
        <h2 className="mb-4 text-foreground">How an agent may interact with this server</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Example request: {snapshot.simulationExamples[0]}
        </p>
        <div className="space-y-3">
          {walkthrough.slice(0, 4).map((step, index) => (
            <div key={step.id} className="rounded-xl bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
              <span className="mr-2 font-medium text-foreground">{index + 1}.</span>
              <span className="text-foreground">{step.title}</span>
              <p className="mt-2">{step.detail}</p>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="p-6">
          <h2 className="mb-4 text-foreground">What is standard</h2>
          <div className="space-y-3">
            {snapshot.server.whatIsStandard.map((item) => (
              <p key={item} className="rounded-xl bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                {item}
              </p>
            ))}
          </div>
        </Panel>

        <Panel className="p-6">
          <h2 className="mb-4 text-foreground">Typical product outcomes</h2>
          <div className="space-y-3">
            {snapshot.server.productOutcomes.map((item) => (
              <p key={item} className="rounded-xl bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                {item}
              </p>
            ))}
          </div>
        </Panel>
      </div>

      {snapshot.warnings.length > 0 ? (
        <Callout title="Warnings and unsupported features" variant="warning">
          <ul className="space-y-2">
            {snapshot.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </Callout>
      ) : null}

      <Panel className="overflow-hidden">
        <div className="border-b border-border px-6 py-4">
          <h2 className="text-foreground">Tools vs Resources vs Prompts</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            A quick comparison for the concepts people most often blur together.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left">
            <thead className="bg-muted/20 text-xs uppercase tracking-[0.18em] text-muted-foreground">
              <tr>
                <th className="px-6 py-4">Concept</th>
                <th className="px-6 py-4">Best For</th>
                <th className="px-6 py-4">What The Agent Does</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.compareRows.map((row) => (
                <tr key={row.concept} className="border-t border-border align-top">
                  <td className="px-6 py-5 font-medium text-foreground">{row.concept}</td>
                  <td className="px-6 py-5 text-sm text-muted-foreground">{row.bestFor}</td>
                  <td className="px-6 py-5 text-sm text-muted-foreground">{row.whatAgentDoes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
