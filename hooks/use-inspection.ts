"use client";

import * as React from "react";

import { cacheInspection, readCachedInspection, saveHistoryItem } from "@/lib/storage";
import type { InspectionResult } from "@/types/mcp";

interface InspectionState {
  data: InspectionResult | null;
  loading: boolean;
  error: string | null;
}

export function useInspection(targetUrl: string | null | undefined) {
  const [state, setState] = React.useState<InspectionState>({
    data: targetUrl ? readCachedInspection(targetUrl) : null,
    loading: false,
    error: null,
  });

  const inspect = React.useCallback(
    async (url: string, options?: { preferCache?: boolean }) => {
      if (!url) {
        setState({ data: null, loading: false, error: null });
        return;
      }

      const cached = readCachedInspection(url);
      if (cached && options?.preferCache !== false) {
        setState({ data: cached, loading: false, error: null });
      } else {
        setState((current) => ({ ...current, loading: true, error: null }));
      }

      try {
        const response = await fetch("/api/inspect", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ targetUrl: url }),
        });

        const payload = (await response.json()) as InspectionResult;
        cacheInspection(payload);
        saveHistoryItem(payload);
        setState({ data: payload, loading: false, error: null });
      } catch (error) {
        setState({
          data: cached ?? null,
          loading: false,
          error: error instanceof Error ? error.message : "Inspection failed",
        });
      }
    },
    [],
  );

  React.useEffect(() => {
    if (!targetUrl) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    void inspect(targetUrl, { preferCache: true });
  }, [inspect, targetUrl]);

  return {
    ...state,
    refresh: () => (targetUrl ? inspect(targetUrl, { preferCache: false }) : Promise.resolve()),
  };
}
