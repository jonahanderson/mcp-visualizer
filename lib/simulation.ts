import type {
  InspectionResult,
  NormalizedPrompt,
  NormalizedResource,
  NormalizedResourceTemplate,
  NormalizedTool,
} from "@/types/mcp";

type Candidate = NormalizedTool | NormalizedResource | NormalizedResourceTemplate | NormalizedPrompt;

export interface SimulationMatch {
  id: string;
  type: Candidate["kind"];
  title: string;
  name: string;
  confidence: "low" | "medium" | "high";
  score: number;
  rationale: string;
}

export interface SimulationResult {
  summary: string;
  matches: SimulationMatch[];
  uncertainty: string;
}

function tokenize(value: string) {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 2);
}

function scoreCandidate(queryTokens: string[], candidate: Candidate) {
  const haystack = `${candidate.name} ${candidate.title} ${
    "description" in candidate ? candidate.description : ""
  } ${"whyAgentsUseIt" in candidate ? candidate.whyAgentsUseIt : ""}`.toLowerCase();

  let score = 0;
  const matched = new Set<string>();

  for (const token of queryTokens) {
    if (haystack.includes(token)) {
      score += 1;
      matched.add(token);
    }
  }

  if (haystack.includes(queryTokens.join(" "))) {
    score += 2;
  }

  if (candidate.kind === "tool" && score > 0) {
    score += candidate.schemaSummary.filter((field) => queryTokens.includes(field.name.toLowerCase())).length;
  }

  return { score, matched: [...matched] };
}

function confidenceFromScore(score: number): SimulationMatch["confidence"] {
  if (score >= 5) {
    return "high";
  }
  if (score >= 3) {
    return "medium";
  }
  return "low";
}

export function simulateIntent(
  query: string,
  inspection: InspectionResult,
): SimulationResult {
  const queryTokens = tokenize(query);
  const candidates: Candidate[] = [
    ...inspection.tools,
    ...inspection.resources,
    ...inspection.resourceTemplates,
    ...inspection.prompts,
  ];

  const matches = candidates
    .map((candidate) => {
      const scored = scoreCandidate(queryTokens, candidate);
      return {
        id: `${candidate.kind}:${candidate.name}`,
        type: candidate.kind,
        title: candidate.title,
        name: candidate.name,
        score: scored.score,
        confidence: confidenceFromScore(scored.score),
        rationale:
          scored.matched.length > 0
            ? `Matched terms: ${scored.matched.join(", ")}. This makes ${candidate.title} look relevant, but the match is still heuristic.`
            : `This item shares only weak semantic hints with the request, so the match is uncertain.`,
      };
    })
    .filter((match) => match.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 8);

  const summary =
    matches.length > 0
      ? `The explorer found ${matches.length} possibly relevant MCP definitions. Tools usually rise when the request sounds action-oriented, while resources rise when it sounds like context gathering.`
      : "The explorer did not find a strong keyword-based match. A real agent might still inspect descriptions or schemas more deeply before deciding.";

  return {
    summary,
    matches,
    uncertainty:
      "This is a teaching aid, not a real planner. It highlights likely candidates and explains why, but it does not claim certainty.",
  };
}
