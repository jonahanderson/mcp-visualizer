"use client";

import * as React from "react";
import { Sparkles, Variable } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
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

export function PromptsPage() {
  const targetUrl = useTargetUrl();
  const { data, loading } = useInspection(targetUrl);
  const [selectedName, setSelectedName] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (data?.prompts[0] && !selectedName) {
      setSelectedName(data.prompts[0].name);
    }
  }, [data, selectedName]);

  if (!targetUrl) {
    return <EmptyTargetState />;
  }

  if (loading && !data) {
    return <LoadingInspection />;
  }

  if (!data) {
    return <EmptyTargetState />;
  }

  const selectedPrompt =
    data.prompts.find((prompt) => prompt.name === selectedName) ?? data.prompts[0];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Prompts"
        title="Template surface"
        description="Prompts are reusable templates exposed by the server. They help teach recommended interaction patterns and can make recurring workflows easier to launch."
      />

      <InspectionAlerts inspection={data} />

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <SectionExplainer
          title="When prompts help"
          icon={<Sparkles className="h-5 w-5" />}
          body={data.education.prompts}
          bullets={[
            "Prompts are useful when a server wants to teach a recommended workflow.",
            "Arguments behave like structured inputs that customize the rendered prompt.",
            "An agent may use prompts when they encode domain guidance that would be tedious to recreate from scratch.",
          ]}
        />

        <Card>
          <div className="space-y-3">
            <CardTitle>Available prompts</CardTitle>
            <CardDescription>
              {data.prompts.length > 0
                ? `${data.prompts.length} prompts discovered on this server.`
                : "This server did not advertise prompt support."}
            </CardDescription>
            <div className="space-y-3">
              {data.prompts.map((prompt) => (
                <button
                  key={prompt.name}
                  onClick={() => setSelectedName(prompt.name)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    selectedPrompt?.name === prompt.name
                      ? "border-primary bg-primary/8"
                      : "border-border bg-card/70 hover:bg-accent/55"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="warning">{prompt.arguments.length} args</Badge>
                    <Badge tone="neutral">{prompt.name}</Badge>
                  </div>
                  <div className="mt-3">
                    <div className="font-medium text-foreground">{prompt.title}</div>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {prompt.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {selectedPrompt ? (
        <Card className="space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="warning">{selectedPrompt.arguments.length} args</Badge>
              <Badge tone="accent">{selectedPrompt.name}</Badge>
            </div>
            <CardTitle>{selectedPrompt.title}</CardTitle>
            <CardDescription>{selectedPrompt.description}</CardDescription>
            <p className="text-sm leading-7 text-muted-foreground">
              {selectedPrompt.whyAgentsUseIt}
            </p>
          </div>

          <div className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
            <div className="space-y-3">
              <CardTitle className="text-lg">Arguments</CardTitle>
              {selectedPrompt.arguments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  This prompt does not require any arguments.
                </p>
              ) : (
                selectedPrompt.arguments.map((arg) => (
                  <div
                    key={arg.name}
                    className="rounded-2xl border border-border/70 bg-background/60 p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Variable className="h-4 w-4 text-primary" />
                      <span className="font-mono text-sm text-foreground">{arg.name}</span>
                      {arg.required ? <Badge tone="warning">required</Badge> : null}
                    </div>
                    {arg.description ? (
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        {arg.description}
                      </p>
                    ) : null}
                  </div>
                ))
              )}
            </div>

            <div className="space-y-4">
              <div>
                <CardTitle className="mb-3 text-lg">Example rendered prompt</CardTitle>
                <div className="rounded-2xl border border-border/70 bg-background/60 p-4 text-sm leading-7 text-muted-foreground">
                  {selectedPrompt.exampleRenderedPrompt}
                </div>
              </div>
              <div>
                <CardTitle className="mb-3 text-lg">Example request payload</CardTitle>
                <JsonViewer value={selectedPrompt.example.request} />
              </div>
              <div>
                <CardTitle className="mb-3 text-lg">Example response payload</CardTitle>
                <JsonViewer value={selectedPrompt.example.response} />
              </div>
              <div>
                <CardTitle className="mb-3 text-lg">Raw advertised JSON</CardTitle>
                <JsonViewer value={selectedPrompt.raw} />
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <Card>
          <CardTitle>No prompts available</CardTitle>
          <CardDescription>
            This server did not advertise prompt templates, so an agent would focus on
            tools and resources instead.
          </CardDescription>
        </Card>
      )}
    </div>
  );
}
