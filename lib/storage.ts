import type { HistoryItem, InspectionResult } from "@/types/mcp";

import { safeJsonParse } from "@/lib/utils";

const HISTORY_KEY = "mcp-explorer.history.v1";

function cacheKey(targetUrl: string) {
  return `mcp-explorer.cache.${targetUrl}`;
}

export function readHistory(): HistoryItem[] {
  if (typeof window === "undefined") {
    return [];
  }

  const parsed = safeJsonParse<HistoryItem[]>(window.localStorage.getItem(HISTORY_KEY) ?? "");
  return Array.isArray(parsed) ? parsed : [];
}

export function writeHistory(items: HistoryItem[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 8)));
}

export function cacheInspection(result: InspectionResult) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(cacheKey(result.targetUrl), JSON.stringify(result));
}

export function readCachedInspection(targetUrl: string): InspectionResult | null {
  if (typeof window === "undefined") {
    return null;
  }

  return safeJsonParse<InspectionResult>(
    window.localStorage.getItem(cacheKey(targetUrl)) ?? "",
  );
}

export function saveHistoryItem(result: InspectionResult) {
  const current = readHistory();
  const nextItem: HistoryItem = {
    targetUrl: result.targetUrl,
    name: result.server.name,
    title: result.server.title,
    inspectedAt: result.inspectedAt,
    status: result.ok ? "ok" : "error",
  };

  const deduped = current.filter((item) => item.targetUrl !== result.targetUrl);
  writeHistory([nextItem, ...deduped]);
}
