"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleHelp,
  LoaderCircle,
  Radio,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { cn, formatDate } from "@/lib/utils";
import type { InspectionResult, JsonValue, TraceEvent } from "@/types/mcp";

export function useTargetUrl() {
  const searchParams = useSearchParams();
  return searchParams.get("target");
}

export function QueryAwareLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const targetUrl = useTargetUrl();
  const suffix = targetUrl ? `?target=${encodeURIComponent(targetUrl)}` : "";
  return (
    <Link href={`${href}${suffix}`} className={className}>
      {children}
    </Link>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-3">
        <Badge tone="accent">{eyebrow}</Badge>
        <div className="space-y-2">
          <h1 className="font-display text-4xl tracking-tight text-foreground">
            {title}
          </h1>
          <p className="max-w-3xl text-sm leading-7 text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      {actions ? <div className="flex items-center gap-3">{actions}</div> : null}
    </div>
  );
}

export function SectionExplainer({
  title,
  icon,
  body,
  bullets,
}: {
  title: string;
  icon?: React.ReactNode;
  body: string;
  bullets?: string[];
}) {
  return (
    <Card className="bg-gradient-to-br from-primary/8 via-background to-background">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-2xl bg-primary/12 p-2 text-primary">
            {icon ?? <BookOpen className="h-5 w-5" />}
          </div>
          <div className="space-y-1">
            <CardTitle>{title}</CardTitle>
            <CardDescription>{body}</CardDescription>
          </div>
        </div>
        {bullets?.length ? (
          <ul className="space-y-2 text-sm text-muted-foreground">
            {bullets.map((bullet) => (
              <li key={bullet} className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-primary/70" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Card>
  );
}

export function EmptyTargetState() {
  return (
    <Card className="border-dashed">
      <div className="space-y-3">
        <CardTitle>No MCP server selected yet</CardTitle>
        <CardDescription>
          Start from the landing page, paste an MCP endpoint, and the explorer will
          inspect the server and teach you what each capability means.
        </CardDescription>
        <Link href="/">
          <Button>
            Go To Landing Page
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </Card>
  );
}

export function LoadingInspection() {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <LoaderCircle className="h-5 w-5 animate-spin text-primary" />
        <div className="space-y-1">
          <CardTitle className="text-lg">Inspecting MCP server</CardTitle>
          <CardDescription>
            Negotiating capabilities, listing definitions, and building the teaching
            view.
          </CardDescription>
        </div>
      </div>
    </Card>
  );
}

export function InspectionAlerts({ inspection }: { inspection: InspectionResult }) {
  if (inspection.errors.length === 0 && inspection.warnings.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      {inspection.errors.map((error) => (
        <Card key={error.title} className="border-danger/40 bg-danger/8">
          <div className="flex gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-danger" />
            <div className="space-y-1">
              <CardTitle className="text-lg">{error.title}</CardTitle>
              <CardDescription>{error.explanation}</CardDescription>
              <p className="text-sm text-foreground">
                Likely cause: <span className="text-muted-foreground">{error.likelyCause}</span>
              </p>
              <p className="text-sm text-foreground">
                Suggested next step:{" "}
                <span className="text-muted-foreground">{error.nextStep}</span>
              </p>
            </div>
          </div>
        </Card>
      ))}
      {inspection.warnings.map((warning) => (
        <Card key={warning} className="border-warning/35 bg-warning/10">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-warning" />
            <div className="space-y-1">
              <CardTitle className="text-lg">Heads up</CardTitle>
              <CardDescription>{warning}</CardDescription>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function StatCard({
  label,
  value,
  helper,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  helper: string;
  tone?: "neutral" | "success" | "warning" | "danger" | "accent";
}) {
  return (
    <Card className="p-5">
      <div className="space-y-3">
        <Badge tone={tone}>{label}</Badge>
        <div className="space-y-1">
          <div className="text-3xl font-semibold tracking-tight text-foreground">
            {value}
          </div>
          <p className="text-sm leading-6 text-muted-foreground">{helper}</p>
        </div>
      </div>
    </Card>
  );
}

export function ConnectionSummary({ inspection }: { inspection: InspectionResult }) {
  return (
    <Card>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={inspection.ok ? "success" : "danger"}>
            {inspection.ok ? "Connected" : "Needs Attention"}
          </Badge>
          <Badge tone="neutral">{inspection.transport.mode}</Badge>
          {inspection.transport.protocolVersion ? (
            <Badge tone="accent">{inspection.transport.protocolVersion}</Badge>
          ) : null}
          {inspection.transport.serverSentEvents ? (
            <Badge tone="warning">SSE Response Detected</Badge>
          ) : null}
        </div>
        <div className="space-y-2">
          <CardTitle>{inspection.server.title ?? inspection.server.name}</CardTitle>
          <CardDescription>{inspection.server.description ?? "No description provided."}</CardDescription>
        </div>
        <dl className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-2">
          <div>
            <dt className="font-medium text-foreground">Target URL</dt>
            <dd className="break-all">{inspection.targetUrl}</dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Inspected</dt>
            <dd>{formatDate(inspection.inspectedAt)}</dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Session</dt>
            <dd>{inspection.transport.sessionId ?? "No session ID returned"}</dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Transport detail</dt>
            <dd>{inspection.transport.contentType ?? "No content-type captured"}</dd>
          </div>
        </dl>
      </div>
    </Card>
  );
}

export function JsonViewer({
  value,
  className,
}: {
  value: JsonValue | null | undefined;
  className?: string;
}) {
  return (
    <pre
      className={cn(
        "overflow-x-auto rounded-2xl border border-border bg-slate-950/95 p-4 font-mono text-xs leading-6 text-slate-100",
        className,
      )}
    >
      {JSON.stringify(value ?? null, null, 2)}
    </pre>
  );
}

export function TraceTimeline({
  trace,
  selectedId,
  onSelect,
}: {
  trace: TraceEvent[];
  selectedId?: string;
  onSelect: (event: TraceEvent) => void;
}) {
  return (
    <div className="space-y-3">
      {trace.map((event) => (
        <button
          key={event.id}
          onClick={() => onSelect(event)}
          className={cn(
            "w-full rounded-2xl border p-4 text-left transition",
            selectedId === event.id
              ? "border-primary bg-primary/8"
              : "border-border bg-card/70 hover:bg-accent/55",
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              tone={
                event.status === "ok"
                  ? "success"
                  : event.status === "warning"
                    ? "warning"
                    : event.status === "error"
                      ? "danger"
                      : "neutral"
              }
            >
              {event.direction}
            </Badge>
            {event.method ? <Badge tone="neutral">{event.method}</Badge> : null}
            {event.durationMs ? <Badge tone="accent">{event.durationMs} ms</Badge> : null}
          </div>
          <div className="mt-3 space-y-1">
            <div className="font-medium text-foreground">{event.label}</div>
            <p className="text-sm leading-6 text-muted-foreground">{event.explanation}</p>
          </div>
        </button>
      ))}
    </div>
  );
}

export function CapabilityGraph({ inspection }: { inspection: InspectionResult }) {
  const cards = [
    {
      title: "Server",
      count: inspection.server.title ?? inspection.server.name,
      helper: "The starting point for every MCP interaction.",
      icon: <Radio className="h-4 w-4" />,
    },
    {
      title: "Tools",
      count: inspection.tools.length,
      helper: "Callable actions and structured operations.",
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
    {
      title: "Resources",
      count: inspection.resources.length + inspection.resourceTemplates.length,
      helper: "Context surfaces identified by URIs or templates.",
      icon: <CircleHelp className="h-4 w-4" />,
    },
    {
      title: "Prompts",
      count: inspection.prompts.length,
      helper: "Reusable prompt templates for users or agents.",
      icon: <BookOpen className="h-4 w-4" />,
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title} className="relative overflow-hidden p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-sky-500 to-emerald-500" />
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-primary">
              {card.icon}
              <span className="text-xs font-semibold uppercase tracking-[0.24em]">
                {card.title}
              </span>
            </div>
            <div className="text-2xl font-semibold tracking-tight text-foreground">
              {card.count}
            </div>
            <p className="text-sm leading-6 text-muted-foreground">{card.helper}</p>
          </div>
        </Card>
      ))}
    </div>
  );
}
