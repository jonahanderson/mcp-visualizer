"use client";

import { useEffect, useState } from "react";
import { BookOpen, Database as DbIcon, FileText } from "lucide-react";

import { Callout } from "@/components/shared/callout";
import { JsonViewer } from "@/components/shared/json-viewer";
import { Panel } from "@/components/shared/panel";
import { NotConnectedState, PageLoadingState } from "@/components/explorer/common";
import type { ResourcePreviewApiResponse } from "@/lib/types";
import { useExplorer } from "@/lib/store/explorer-context";

const typeIcons = {
  Markdown: FileText,
  JSON: DbIcon,
};

const categoryColors: Record<string, string> = {
  Markdown: "bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
  JSON: "bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
  Text: "bg-slate-100 text-slate-700 dark:bg-slate-500/10 dark:text-slate-300",
  Binary: "bg-muted text-muted-foreground",
};

export function ResourcesPage() {
  const { snapshot, isHydrated, setResourcePreview } = useExplorer();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadingUri, setLoadingUri] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  useEffect(() => {
    if (!snapshot?.resources.length) return;
    setSelectedId((current) => current ?? snapshot.resources[0]?.id ?? null);
  }, [snapshot]);

  const selected =
    snapshot?.resources.find((resource) => resource.id === selectedId) ?? snapshot?.resources[0];

  useEffect(() => {
    if (!snapshot || !selected || selected.preview || loadingUri === selected.uri) {
      return;
    }

    let cancelled = false;

    const loadPreview = async () => {
      setLoadingUri(selected.uri);
      setPreviewError(null);

      try {
        const response = await fetch("/api/resource-preview", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url: snapshot.sourceUrl,
            uri: selected.uri,
          }),
        });

        const data = (await response.json()) as ResourcePreviewApiResponse;

        if (cancelled) {
          return;
        }

        if (!data.ok) {
          setPreviewError(data.error.message);
          return;
        }

        setResourcePreview(selected.uri, data.preview);
      } catch (error) {
        if (!cancelled) {
          setPreviewError(error instanceof Error ? error.message : "Could not load resource preview.");
        }
      } finally {
        if (!cancelled) {
          setLoadingUri(null);
        }
      }
    };

    void loadPreview();

    return () => {
      cancelled = true;
    };
  }, [loadingUri, selected, setResourcePreview, snapshot]);

  if (!isHydrated) {
    return <PageLoadingState title="Resources" />;
  }

  if (!snapshot) {
    return (
      <NotConnectedState
        title="No resources listed yet"
        description="Connect to a server first so the app can show the URI-based context an agent could read before it decides to call a tool."
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6 md:p-10">
      <div>
        <h1 className="mb-1 text-foreground">Resources</h1>
        <p className="text-muted-foreground">
          {snapshot.resources.length} resources available for context gathering
        </p>
      </div>

      <div className="space-y-3">
        {snapshot.resources.map((resource) => {
          const Icon = typeIcons[resource.category as keyof typeof typeIcons] ?? BookOpen;

          return (
            <button
              key={resource.id}
              onClick={() => setSelectedId(resource.id)}
              className="block w-full text-left"
            >
              <div
                className={`rounded-xl border bg-card p-5 transition-shadow hover:shadow-md hover:shadow-black/5 ${
                  selected?.id === resource.id ? "border-primary/30" : "border-border"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent">
                      <Icon className="h-5 w-5 text-foreground" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="mb-0.5 text-foreground">{resource.title}</h3>
                      <p className="truncate font-mono text-sm text-muted-foreground">
                        {resource.uri}
                      </p>
                      <p className="mt-2 text-sm text-muted-foreground">{resource.description}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${categoryColors[resource.category] ?? "bg-muted text-muted-foreground"}`}
                  >
                    {resource.category.toLowerCase()}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <Callout title="Why resources matter">
        <p>{selected?.explanation.summary}</p>
        <p className="mt-2">{selected?.explanation.whyAgentCares}</p>
      </Callout>

      {selected ? (
        <Panel className="p-6">
          <h2 className="mb-2 text-foreground">{selected.title} preview</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            This is the kind of grounded context an agent may read before it decides whether to call a tool.
          </p>

          {loadingUri === selected.uri ? (
            <div className="rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">
              Loading preview for <span className="font-mono">{selected.uri}</span>…
            </div>
          ) : selected.preview && selected.preview.kind !== "unavailable" ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-muted/50 p-4">
                <pre className="whitespace-pre-wrap text-sm text-foreground">
                  <code>{selected.preview.excerpt}</code>
                </pre>
              </div>
              {selected.preview.raw ? <JsonViewer value={selected.preview.raw} /> : null}
            </div>
          ) : (
            <>
              {previewError ? (
                <Callout title="Preview failed to load" variant="warning">
                  <p>{previewError}</p>
                </Callout>
              ) : (
                <Callout title="Preview unavailable" variant="warning">
                  <p>
                    {selected.preview?.excerpt ??
                      "This resource was listed successfully, but the server did not return inline content for a preview."}
                  </p>
                </Callout>
              )}
            </>
          )}
        </Panel>
      ) : null}
    </div>
  );
}
