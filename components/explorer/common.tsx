import { Badge } from "@/components/shared/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel } from "@/components/shared/panel";
import { cn } from "@/lib/utils";

export function RiskBadge({ level }: { level: "low" | "medium" | "high" }) {
  return (
    <Badge
      className={cn(
        level === "low" && "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
        level === "medium" && "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300",
        level === "high" && "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300",
      )}
    >
      {level} risk
    </Badge>
  );
}

export function ConfidenceBadge({
  confidence,
}: {
  confidence: "low" | "medium" | "high";
}) {
  return (
    <Badge
      className={cn(
        confidence === "low" && "border-border/80 bg-accent text-muted-foreground",
        confidence === "medium" && "border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-300",
        confidence === "high" && "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      )}
    >
      {confidence} confidence
    </Badge>
  );
}

export function NotConnectedState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return <EmptyState title={title} description={description} />;
}

export function PageLoadingState({
  title,
}: {
  title: string;
}) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6 md:p-10">
      <div>
        <div className="h-8 w-40 rounded-lg bg-muted/70" />
        <div className="mt-3 h-4 w-72 rounded bg-muted/50" />
      </div>
      <Panel className="p-6">
        <div className="space-y-3">
          <div className="h-4 w-28 rounded bg-muted/60" />
          <div className="h-20 rounded-xl bg-muted/40" />
          <div className="h-20 rounded-xl bg-muted/40" />
          <div className="h-20 rounded-xl bg-muted/40" />
        </div>
      </Panel>
      <p className="text-sm text-muted-foreground">Loading {title.toLowerCase()}…</p>
    </div>
  );
}
