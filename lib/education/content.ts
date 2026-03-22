import type { CapabilityRecord, EducationalCallouts, JsonObject } from "@/types/mcp";

import { toTitleCase } from "@/lib/utils";

const CAPABILITY_COPY: Record<
  string,
  { badge: string; description: string; whyItMatters: string }
> = {
  tools: {
    badge: "Action surface",
    description:
      "Tools let the server expose actions or queries that an agent can call with structured arguments.",
    whyItMatters:
      "Agents inspect tool names, descriptions, and schemas to decide when an action is a good fit for the user's request.",
  },
  resources: {
    badge: "Context surface",
    description:
      "Resources are read-oriented pieces of context identified by URIs, like files, docs, or records.",
    whyItMatters:
      "Agents use resources to gather grounding information before answering or before deciding which tool to call.",
  },
  prompts: {
    badge: "Prompt surface",
    description:
      "Prompts are reusable prompt templates the server publishes so clients can render or launch guided interactions.",
    whyItMatters:
      "Agents and users can lean on prompts when the server has a recommended workflow or domain-specific template.",
  },
  logging: {
    badge: "Diagnostics",
    description:
      "Logging lets the server send structured log messages during operations.",
    whyItMatters:
      "An agent or debugger can use logs to understand failures, progress, and server-side decisions.",
  },
  completions: {
    badge: "Assistive UX",
    description:
      "Completions help clients suggest argument values or other structured input choices.",
    whyItMatters:
      "Schemas tell you what is allowed; completions help you fill those fields more accurately.",
  },
  tasks: {
    badge: "Workflow surface",
    description:
      "Tasks expose richer workflow-style operations that can span multiple requests.",
    whyItMatters:
      "They hint that the server supports longer-running, multi-step flows rather than just single RPC calls.",
  },
  experimental: {
    badge: "Experimental",
    description:
      "Experimental capabilities describe non-standard extensions beyond the core MCP feature set.",
    whyItMatters:
      "They can be powerful, but agents need to treat them carefully because they may not be portable across servers.",
  },
};

export function buildEducationalCallouts(): EducationalCallouts {
  return {
    overview:
      "MCP is a JSON-RPC protocol for discovering and using server-provided capabilities. A good client does not guess blindly; it starts by negotiating capabilities, reading definitions, and then deciding what to inspect or call.",
    tools:
      "Tools let an agent take actions or query external systems. The model usually chooses among them by comparing the user's request to each tool's name, description, and input schema.",
    resources:
      "Resources provide context or read-only data identified by URIs. They help an agent gather facts before it answers or before it decides whether a tool call is necessary.",
    prompts:
      "Prompts are reusable prompt templates exposed by the server. They are useful when a server wants to teach the client a recommended interaction pattern.",
    schemas:
      "Schemas matter because they tell the model what fields exist, which ones are required, and what shape a valid request should take. This is a big part of how tool use stays reliable.",
    lifecycle: [
      "1. The client opens an MCP transport and sends initialize.",
      "2. The server replies with its protocol version, metadata, and capabilities.",
      "3. The client sends notifications/initialized and begins normal operations.",
      "4. The client lists tools, resources, prompts, or templates based on those negotiated capabilities.",
      "5. Later, an agent may read resources, render prompts, or call tools using the discovered schemas.",
    ],
    failures: [
      "Invalid URL: the target is not a valid HTTP or HTTPS MCP endpoint.",
      "Unreachable server: the host did not respond, timed out, or rejected the connection.",
      "Non-MCP endpoint: the server responded, but not with MCP-compatible JSON-RPC behavior.",
      "Unsupported transport: some older servers still use legacy HTTP+SSE rather than Streamable HTTP.",
      "Malformed response: the endpoint replied with content that could not be parsed as valid JSON-RPC.",
      "Auth required: the server likely expects OAuth or another authorization flow before access.",
    ],
  };
}

export function buildCapabilityRecords(
  capabilities: JsonObject,
  counts: {
    tools: number;
    resources: number;
    templates: number;
    prompts: number;
  },
): CapabilityRecord[] {
  const keys = new Set<string>([
    "tools",
    "resources",
    "prompts",
    "logging",
    "completions",
    "tasks",
    "experimental",
    ...Object.keys(capabilities ?? {}),
  ]);

  return [...keys]
    .map((key) => {
      const entry = CAPABILITY_COPY[key] ?? {
        badge: "Capability",
        description: `${toTitleCase(key)} is advertised by the server as an available capability.`,
        whyItMatters:
          "Agents use capability negotiation to learn which protocol features are actually safe to rely on.",
      };
      const raw = capabilities?.[key];
      const supported = raw !== undefined;
      const details: string[] = [];

      if (key === "tools") {
        details.push(`${counts.tools} tools discovered.`);
      }

      if (key === "resources") {
        details.push(`${counts.resources} resources discovered.`);
        details.push(`${counts.templates} resource templates discovered.`);
      }

      if (key === "prompts") {
        details.push(`${counts.prompts} prompts discovered.`);
      }

      if (supported && raw && typeof raw === "object" && !Array.isArray(raw)) {
        for (const [subKey, subValue] of Object.entries(raw)) {
          if (typeof subValue === "boolean") {
            details.push(`${toTitleCase(subKey)}: ${subValue ? "yes" : "no"}`);
          } else {
            details.push(`${toTitleCase(subKey)} available.`);
          }
        }
      }

      return {
        key,
        supported,
        badge: entry.badge,
        description: entry.description,
        whyItMatters: entry.whyItMatters,
        details,
      };
    })
    .sort((left, right) => Number(right.supported) - Number(left.supported));
}
