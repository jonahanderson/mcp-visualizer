"use client";

import * as React from "react";
import { GraduationCap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { useInspection } from "@/hooks/use-inspection";

import {
  EmptyTargetState,
  InspectionAlerts,
  LoadingInspection,
  PageHeader,
  SectionExplainer,
  useTargetUrl,
} from "./shared";

export function TeachPage() {
  const targetUrl = useTargetUrl();
  const { data, loading } = useInspection(targetUrl);
  const [stepIndex, setStepIndex] = React.useState(0);

  if (!targetUrl) {
    return <EmptyTargetState />;
  }

  if (loading && !data) {
    return <LoadingInspection />;
  }

  if (!data) {
    return <EmptyTargetState />;
  }

  const firstTool = data.tools[0];
  const steps = [
    {
      title: "Start here",
      body:
        "MCP is a JSON-RPC protocol. The client does not assume endpoints like /tools or /resources. It first initializes, learns capabilities, and only then inspects the definitions the server advertises.",
    },
    {
      title: "How connection works",
      body: `This inspection used ${data.transport.mode}. The client sent initialize, negotiated protocol ${
        data.transport.protocolVersion ?? "version details"
      }, and then sent notifications/initialized before listing definitions.`,
    },
    {
      title: "What this server exposes",
      body: `This server currently exposes ${data.tools.length} tools, ${data.resources.length} resources, ${data.resourceTemplates.length} resource templates, and ${data.prompts.length} prompts.`,
    },
    {
      title: "How an agent would choose a tool",
      body: firstTool
        ? `A likely first candidate here is ${firstTool.title}. An agent would compare the user's request to that tool's name, description, and required fields before deciding whether it can call it safely.`
        : "This server did not expose tools, so an agent would likely lean on resources or prompts first.",
    },
    {
      title: "Why schema fields matter",
      body: firstTool
        ? `The selected sample tool advertises ${firstTool.schemaSummary.length} structured fields. Required fields tell the model what information it must gather before calling the tool.`
        : "Schemas reduce ambiguity by telling the client exactly what a valid request should look like.",
    },
    {
      title: "Typical failure modes",
      body:
        "Common problems include invalid URLs, non-MCP endpoints, unsupported transports, auth requirements, malformed JSON-RPC responses, and timeouts. Good tooling explains each one in plain English instead of just throwing raw errors.",
    },
  ];

  const activeStep = steps[stepIndex];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teach Me"
        title="Guided walkthrough"
        description="This tutorial mode turns the connected server into a step-by-step lesson so a beginner can understand how discovery, schemas, and tool selection fit together."
      />

      <InspectionAlerts inspection={data} />

      <SectionExplainer
        title="Teach Me mode"
        icon={<GraduationCap className="h-5 w-5" />}
        body="Move through the walkthrough on the left. Each step ties a protocol concept to the real server you just inspected."
      />

      <div className="grid gap-4 xl:grid-cols-[0.82fr_1.18fr]">
        <Card>
          <div className="space-y-3">
            {steps.map((step, index) => (
              <button
                key={step.title}
                onClick={() => setStepIndex(index)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  index === stepIndex
                    ? "border-primary bg-primary/8"
                    : "border-border bg-background/60 hover:bg-accent/55"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Badge tone={index === stepIndex ? "accent" : "neutral"}>
                    Step {index + 1}
                  </Badge>
                  <span className="font-medium text-foreground">{step.title}</span>
                </div>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <div className="space-y-4">
            <Badge tone="accent">Step {stepIndex + 1}</Badge>
            <CardTitle>{activeStep.title}</CardTitle>
            <CardDescription>{activeStep.body}</CardDescription>
            <div className="rounded-2xl border border-border/70 bg-background/60 p-4 text-sm leading-7 text-muted-foreground">
              {stepIndex === 2
                ? "What an agent sees here: a menu of capabilities and definitions. Discovery happens before decision-making."
                : stepIndex === 3
                  ? "What an agent sees here: tool metadata plus a schema. Those details are how it narrows the option set."
                  : stepIndex === 4
                    ? "What an agent sees here: a contract for valid input. This is why tool use is more reliable than free-form guesswork."
                    : "What an agent sees here: protocol context connected to the real server you inspected."}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
