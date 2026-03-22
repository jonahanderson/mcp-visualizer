"use client";

import { useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Circle, Sparkles } from "lucide-react";

import { Panel } from "@/components/shared/panel";
import { NotConnectedState, PageLoadingState } from "@/components/explorer/common";
import { useExplorer } from "@/lib/store/explorer-context";

const conceptIcons: Record<string, string> = {
  protocol: "Protocol",
  connection: "Connection",
  discovery: "Discovery",
  concepts: "Concepts",
  schemas: "Schemas",
  lifecycle: "Lifecycle",
  errors: "Errors",
};

export function TeachMePage() {
  const { snapshot, isHydrated } = useExplorer();
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  if (!isHydrated) {
    return <PageLoadingState title="Teach Me" />;
  }

  if (!snapshot) {
    return (
      <NotConnectedState
        title="No guided walkthrough available yet"
        description="Connect to a server first so Teach Me mode can turn the discovered tools, resources, and prompts into a step-by-step tutorial."
      />
    );
  }

  const step = snapshot.teachMe[currentStep];
  const progress = ((currentStep + 1) / snapshot.teachMe.length) * 100;

  const markComplete = () => {
    setCompletedSteps((previous) => new Set([...previous, currentStep]));
    if (currentStep < snapshot.teachMe.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  return (
    <div className="mx-auto max-w-4xl p-6 md:p-10">
      <div className="mb-8">
        <div className="mb-1 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-500" />
          <h1 className="text-foreground">Teach Me MCP</h1>
        </div>
        <p className="text-muted-foreground">Step-by-step walkthrough of MCP concepts</p>
      </div>

      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            Step {currentStep + 1} of {snapshot.teachMe.length}
          </span>
          <span className="text-sm text-muted-foreground">{Math.round(progress)}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
        <div className="hidden space-y-1 lg:block">
          {snapshot.teachMe.map((item, index) => (
            <button
              key={item.id}
              onClick={() => setCurrentStep(index)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                index === currentStep
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {completedSteps.has(index) ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-green-500" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 opacity-40" />
              )}
              <span className="truncate text-sm">{item.title}</span>
            </button>
          ))}
        </div>

        <div>
          <Panel className="p-8 md:p-10">
            <div className="mb-6 text-sm uppercase tracking-[0.18em] text-muted-foreground">
              {conceptIcons[step.concept] ?? "Guide"}
            </div>
            <h2 className="mb-4 text-foreground" style={{ fontSize: "1.5rem" }}>
              {step.title}
            </h2>
            <p className="leading-relaxed text-muted-foreground" style={{ fontSize: "1.05rem" }}>
              {step.body}
            </p>
            <div className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">
              <p className="mb-1 font-medium opacity-90">Takeaway</p>
              <p className="opacity-75">{step.takeaway}</p>
            </div>

            <div className="mt-8 flex items-center justify-between">
              <button
                onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                disabled={currentStep === 0}
                className="flex items-center gap-1 rounded-lg px-4 py-2 text-muted-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <button
                onClick={markComplete}
                className="flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-primary-foreground transition-opacity hover:opacity-90"
              >
                {currentStep < snapshot.teachMe.length - 1 ? (
                  <>
                    <span>Got it, next</span>
                    <ChevronRight className="h-4 w-4" />
                  </>
                ) : (
                  <span>Complete</span>
                )}
              </button>
            </div>
          </Panel>

          <div className="mt-6 flex justify-center gap-1.5 lg:hidden">
            {snapshot.teachMe.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentStep(index)}
                className={`h-2 w-2 rounded-full transition-colors ${
                  index === currentStep
                    ? "bg-primary"
                    : completedSteps.has(index)
                      ? "bg-green-400"
                      : "bg-muted"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
