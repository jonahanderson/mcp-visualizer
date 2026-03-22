"use client";

import * as React from "react";

import { readHistory } from "@/lib/storage";
import type { HistoryItem } from "@/types/mcp";

export function useServerHistory() {
  const [history, setHistory] = React.useState<HistoryItem[]>([]);

  React.useEffect(() => {
    setHistory(readHistory());
  }, []);

  return history;
}
