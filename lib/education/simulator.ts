import type {
  AgentWalkthroughStep,
  ExplorerSnapshot,
  NormalizedPrompt,
  NormalizedResource,
  NormalizedTool,
  SimulationCandidate,
  SimulationResult,
} from "@/lib/types";
import { tokenize } from "@/lib/utils";

const ACTION_WORDS = ["create", "update", "delete", "send", "write", "book", "schedule"];
const CONTEXT_WORDS = ["read", "explain", "show", "compare", "summarize", "understand", "find"];

export function simulateAgentSelection(
  request: string,
  snapshot: ExplorerSnapshot,
): SimulationResult {
  const toolCandidates = snapshot.tools.map((tool) => scoreTool(tool, request));
  const resourceCandidates = snapshot.resources.map((resource) => scoreResource(resource, request));
  const promptCandidates = snapshot.prompts.map((prompt) => scorePrompt(prompt, request));

  const candidates = [...toolCandidates, ...resourceCandidates, ...promptCandidates]
    .filter((candidate) => candidate.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 6);

  return {
    candidates,
    summary:
      candidates.length > 0
        ? "These are the items that look most relevant from names, descriptions, and schemas. A real model may still inspect more context before acting."
        : "No strong match stood out. In a real session the model would probably ask a follow-up question or inspect more resources first.",
    standardFlow: [
      "Inspect tool, resource, and prompt definitions before acting.",
      "Prefer read-only context when the request is still ambiguous.",
      "Call a tool only after the arguments are clear enough to satisfy the schema.",
    ],
    walkthrough: buildWalkthrough(request, snapshot, candidates),
  };
}

function scoreTool(tool: NormalizedTool, request: string): SimulationCandidate {
  const queryTokens = new Set(tokenize(request));
  const nameTokens = tokenize(tool.name);
  const descriptionTokens = tokenize(`${tool.title} ${tool.description}`);
  const schemaTokens = Object.keys(tool.inputSchema.properties ?? {}).flatMap((key) => tokenize(key));
  const reasons: string[] = [];
  let score = 0;

  score += overlapScore(queryTokens, nameTokens, 4, reasons, "The request overlaps with the tool name.");
  score += overlapScore(
    queryTokens,
    descriptionTokens,
    2,
    reasons,
    "The request overlaps with the tool description.",
  );
  score += overlapScore(
    queryTokens,
    schemaTokens,
    2,
    reasons,
    "The request references fields that appear in the tool schema.",
  );

  if (matchesIntent(request, ACTION_WORDS)) {
    score += tool.riskLevel === "high" ? 2 : 1;
    reasons.push("The request sounds action-oriented, which usually pushes the agent toward tools.");
  }

  if (tool.riskLevel !== "low") {
    reasons.push("The agent should verify intent because this tool may have side effects.");
  }

  return finalizeCandidate(tool.name, tool.title, "tool", score, reasons, tool.riskLevel !== "low");
}

function scoreResource(resource: NormalizedResource, request: string): SimulationCandidate {
  const queryTokens = new Set(tokenize(request));
  const resourceTokens = tokenize(`${resource.name} ${resource.description} ${resource.uri}`);
  const reasons: string[] = [];
  let score = 0;

  score += overlapScore(
    queryTokens,
    resourceTokens,
    3,
    reasons,
    "The request overlaps with the resource name, description, or URI.",
  );

  if (matchesIntent(request, CONTEXT_WORDS)) {
    score += 2;
    reasons.push("The request sounds like a context-gathering task, so resources are a natural first stop.");
  }

  return finalizeCandidate(
    resource.uri,
    resource.title,
    "resource",
    score,
    reasons,
    false,
  );
}

function scorePrompt(prompt: NormalizedPrompt, request: string): SimulationCandidate {
  const queryTokens = new Set(tokenize(request));
  const promptTokens = tokenize(
    `${prompt.name} ${prompt.description} ${prompt.arguments.map((argument) => argument.name).join(" ")}`,
  );
  const reasons: string[] = [];
  let score = 0;

  score += overlapScore(
    queryTokens,
    promptTokens,
    3,
    reasons,
    "The request overlaps with the prompt template metadata.",
  );

  if (request.toLowerCase().includes("draft") || request.toLowerCase().includes("summarize")) {
    score += 2;
    reasons.push("The request sounds like a reusable writing or summarization workflow, which is a common prompt fit.");
  }

  return finalizeCandidate(prompt.name, prompt.title, "prompt", score, reasons, false);
}

function overlapScore(
  queryTokens: Set<string>,
  comparisonTokens: string[],
  weight: number,
  reasons: string[],
  reason: string,
) {
  const overlap = comparisonTokens.filter((token) => queryTokens.has(token));

  if (overlap.length === 0) {
    return 0;
  }

  reasons.push(`${reason} Matched: ${overlap.slice(0, 4).join(", ")}.`);
  return overlap.length * weight;
}

function finalizeCandidate(
  id: string,
  label: string,
  type: SimulationCandidate["type"],
  score: number,
  reasons: string[],
  hasRisk: boolean,
): SimulationCandidate {
  return {
    id,
    label,
    type,
    score,
    why: reasons,
    confidence: score >= 9 ? "high" : score >= 5 ? "medium" : "low",
    caution: hasRisk
      ? "This looks relevant, but the agent should confirm intent because the item may change state."
      : "This looks relevant, but the agent should still inspect the schema or URI before using it.",
  };
}

function matchesIntent(request: string, words: string[]) {
  const lowered = request.toLowerCase();
  return words.some((word) => lowered.includes(word));
}

function buildWalkthrough(
  request: string,
  snapshot: ExplorerSnapshot,
  candidates: SimulationCandidate[],
): AgentWalkthroughStep[] {
  const steps: AgentWalkthroughStep[] = [
    {
      id: "initialize",
      title: "Initialize and discover capabilities",
      detail: `The agent connects, sends initialize, and learns that this server exposes ${snapshot.tools.length} tools, ${snapshot.resources.length} resources, and ${snapshot.prompts.length} prompts.`,
    },
    {
      id: "inspect-definitions",
      title: "Inspect definitions before acting",
      detail:
        "A standard MCP client lists the available objects and reads names, descriptions, and schemas before deciding what to do next.",
    },
  ];

  const topTool = candidates.find((candidate) => candidate.type === "tool");
  const topResource = candidates.find((candidate) => candidate.type === "resource");
  const topPrompt = candidates.find((candidate) => candidate.type === "prompt");

  if (topResource) {
    const resource = snapshot.resources.find((item) => item.uri === topResource.id);
    if (resource) {
      steps.push({
        id: "read-resource",
        title: `Read resource: ${resource.title}`,
        detail:
          "Because the request still benefits from context, the agent may read a resource first to ground its next step instead of jumping straight to an action.",
        payload: resource.exampleInvocation.request,
      });
    }
  }

  if (topPrompt && (!topTool || topPrompt.score >= topTool.score - 1)) {
    const prompt = snapshot.prompts.find((item) => item.name === topPrompt.id);
    if (prompt) {
      steps.push({
        id: "use-prompt",
        title: `Fetch prompt template: ${prompt.title}`,
        detail:
          "The agent may use a server-defined prompt template when the task looks like a reusable workflow such as summarizing, drafting, or formatting an answer.",
        payload: prompt.exampleInvocation.request,
      });
    }
  }

  if (topTool) {
    const tool = snapshot.tools.find((item) => item.name === topTool.id);
    if (tool) {
      steps.push({
        id: "call-tool",
        title: `Call tool: ${tool.title}`,
        detail:
          "Once the schema looks satisfiable, the agent constructs arguments and sends a `tools/call` request. This is usually the first side-effectful or live-system step.",
        payload: tool.exampleInvocation.request,
      });
    }
  } else {
    steps.push({
      id: "follow-up",
      title: "Ask a follow-up or stay read-only",
      detail:
        "No tool looks like a strong match yet, so the safer agent behavior is to ask for clarification or continue reading context instead of forcing a tool call.",
      payload: {
        type: "follow_up",
        request,
      },
    });
  }

  steps.push({
    id: "respond",
    title: "Interpret the result and answer the user",
    detail:
      "After reading resource content or receiving a tool result, the model turns that structured output back into a plain-English response, ideally explaining what it used and why.",
  });

  return steps;
}
