"use client";

import { useEffect, useState } from "react";
import { MessageSquare } from "lucide-react";

import { Callout } from "@/components/shared/callout";
import { JsonViewer } from "@/components/shared/json-viewer";
import { Panel } from "@/components/shared/panel";
import { NotConnectedState, PageLoadingState } from "@/components/explorer/common";
import { useExplorer } from "@/lib/store/explorer-context";

export function PromptsPage() {
  const { snapshot, isHydrated } = useExplorer();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!snapshot?.prompts.length) return;
    setSelectedId((current) => current ?? snapshot.prompts[0]?.id ?? null);
  }, [snapshot]);

  const selected =
    snapshot?.prompts.find((prompt) => prompt.id === selectedId) ?? snapshot?.prompts[0];

  if (!isHydrated) {
    return <PageLoadingState title="Prompts" />;
  }

  if (!snapshot) {
    return (
      <NotConnectedState
        title="No prompt templates available yet"
        description="Connect to a server first so the app can show reusable prompt templates and explain where they fit relative to tools and resources."
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6 md:p-10">
      <div>
        <h1 className="mb-1 text-foreground">Prompts</h1>
        <p className="text-muted-foreground">
          {snapshot.prompts.length} reusable prompt templates
        </p>
      </div>

      <div className="space-y-4">
        {snapshot.prompts.map((prompt) => (
          <button
            key={prompt.id}
            onClick={() => setSelectedId(prompt.id)}
            className="block w-full text-left"
          >
            <div
              className={`rounded-xl border bg-card p-6 ${
                selected?.id === prompt.id ? "border-primary/30" : "border-border"
              }`}
            >
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-500/10">
                  <MessageSquare className="h-4 w-4 text-violet-600 dark:text-violet-300" />
                </div>
                <h3 className="font-mono text-foreground">{prompt.name}</h3>
              </div>
              <p className="mb-4 text-muted-foreground">{prompt.description}</p>

              {prompt.arguments.length > 0 ? (
                <div>
                  <p className="mb-2 text-sm text-muted-foreground">Arguments</p>
                  <div className="space-y-2">
                    {prompt.arguments.map((argument) => (
                      <div
                        key={argument.name}
                        className="flex items-center gap-3 rounded-lg bg-muted/40 px-3 py-2"
                      >
                        <span className="font-mono text-sm text-foreground">{argument.name}</span>
                        {argument.required ? (
                          <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-300">
                            required
                          </span>
                        ) : null}
                        <span className="ml-auto text-sm text-muted-foreground">
                          {argument.description}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </button>
        ))}
      </div>

      <Callout title="When agents use prompts">
        <p>{selected?.explanation.summary}</p>
        <p className="mt-2">{selected?.explanation.whyAgentCares}</p>
      </Callout>

      {selected ? (
        <Panel className="p-6">
          <h2 className="mb-2 text-foreground">{selected.title} example</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            A server-defined prompt template can help the model reuse a known-good workflow instead of inventing a structure from scratch.
          </p>
          <div className="space-y-4">
            <div className="rounded-xl bg-muted/50 p-4">
              <pre className="whitespace-pre-wrap text-sm text-foreground">
                <code>{selected.renderedPreview}</code>
              </pre>
            </div>
            <JsonViewer value={selected.exampleInvocation.request} />
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
