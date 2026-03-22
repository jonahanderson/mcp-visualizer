import {
  COMPARISON_ROWS,
  PRODUCT_OUTCOMES,
  WHAT_IS_STANDARD,
  buildTeachMeSteps,
} from "@/lib/education/content";
import type {
  CapabilityCard,
  ExplorerSnapshot,
  JsonObject,
  JsonSchemaShape,
  JsonValue,
  NormalizedPrompt,
  NormalizedResource,
  NormalizedTool,
  ResourcePreview,
  TraceEvent,
  TransportKind,
} from "@/lib/types";
import { safeJson, schemaPlaceholder, summarizeSchema, titleFromIdentifier } from "@/lib/utils";

interface NormalizeInspectionInput {
  sourceUrl: string;
  usingMock: boolean;
  transport: TransportKind;
  inspectedAt?: string;
  warnings?: string[];
  serverInfo: {
    name?: string;
    version?: string;
    description?: string;
    websiteUrl?: string;
  };
  protocolVersion?: string;
  capabilities?: Record<string, unknown>;
  tools?: Array<{
    name: string;
    title?: string;
    description?: string;
    inputSchema: JsonSchemaShape;
    outputSchema?: JsonSchemaShape;
    annotations?: {
      title?: string;
      readOnlyHint?: boolean;
      destructiveHint?: boolean;
      idempotentHint?: boolean;
      openWorldHint?: boolean;
    };
  }>;
  resources?: Array<{
    uri: string;
    name: string;
    title?: string;
    description?: string;
    mimeType?: string;
    preview?: ResourcePreview;
  }>;
  prompts?: Array<{
    name: string;
    title?: string;
    description?: string;
    arguments?: Array<{
      name: string;
      description?: string;
      required?: boolean;
    }>;
  }>;
  trace?: TraceEvent[];
}

type ToolSeed = NonNullable<NormalizeInspectionInput["tools"]>[number];
type ResourceSeed = NonNullable<NormalizeInspectionInput["resources"]>[number];
type PromptSeed = NonNullable<NormalizeInspectionInput["prompts"]>[number];
type PromptArgumentSeed = NonNullable<PromptSeed["arguments"]>[number];

export function normalizeInspection(input: NormalizeInspectionInput): ExplorerSnapshot {
  const capabilities = normalizeCapabilities(input.capabilities ?? {});
  const tools = (input.tools ?? []).map(normalizeTool);
  const resources = (input.resources ?? []).map(normalizeResource);
  const prompts = (input.prompts ?? []).map(normalizePrompt);

  const snapshot: ExplorerSnapshot = {
    id: `${input.sourceUrl}-${input.inspectedAt ?? new Date().toISOString()}`,
    inspectedAt: input.inspectedAt ?? new Date().toISOString(),
    sourceUrl: input.sourceUrl,
    usingMock: input.usingMock,
    transport: input.transport,
    warnings: input.warnings ?? [],
    server: {
      name: input.serverInfo.name ?? "Unknown MCP server",
      version: input.serverInfo.version ?? "unknown",
      status:
        tools.length + resources.length + prompts.length > 0
          ? "connected"
          : "partial",
      protocolVersion: input.protocolVersion ?? "unknown",
      transportLabel: transportLabel(input.transport),
      sourceUrl: input.sourceUrl,
      description: input.serverInfo.description,
      websiteUrl: input.serverInfo.websiteUrl,
      capabilities,
      firstLook:
        "A standard MCP client first learns the server protocol version and capability flags, then lists the objects behind those capabilities.",
      whatIsStandard: WHAT_IS_STANDARD,
      productOutcomes: PRODUCT_OUTCOMES,
    },
    tools,
    resources,
    prompts,
    trace: input.trace ?? [],
    compareRows: COMPARISON_ROWS,
    teachMe: [],
    simulationExamples: [
      "Summarize the onboarding handbook and tell me which tool or resource the agent should inspect first.",
      "Draft a response to a customer message and explain whether a prompt template would help.",
      "Find the safest way for the agent to answer a question without taking any write actions.",
    ],
  };

  snapshot.teachMe = buildTeachMeSteps(snapshot);
  return snapshot;
}

function normalizeCapabilities(raw: Record<string, unknown>): CapabilityCard[] {
  const capabilityDefinitions: Array<{
    key: string;
    label: string;
    detail: string;
    whyItMatters: string;
  }> = [
    {
      key: "tools",
      label: "Tools",
      detail: "Callable operations the agent can ask the server to perform.",
      whyItMatters: "Tools are how the model leaves pure text generation and interacts with an external system.",
    },
    {
      key: "resources",
      label: "Resources",
      detail: "URI-addressable context the model can read.",
      whyItMatters: "Resources help the agent ground itself before it answers or acts.",
    },
    {
      key: "prompts",
      label: "Prompts",
      detail: "Reusable prompt templates the server exposes.",
      whyItMatters: "Prompts make recurring workflows more consistent and easier to reuse.",
    },
    {
      key: "logging",
      label: "Logging",
      detail: "Server-originated log messages or related diagnostics.",
      whyItMatters: "Logging improves debugging and helps explain what happened during a session.",
    },
    {
      key: "completions",
      label: "Completions",
      detail: "Structured completion helpers for known fields or partial inputs.",
      whyItMatters: "Completion support can help agents fill arguments more accurately.",
    },
    {
      key: "tasks",
      label: "Tasks",
      detail: "Long-running or resumable work that can be tracked separately from a single response.",
      whyItMatters: "Tasks help when work is asynchronous or too big for a one-shot call.",
    },
  ];

  return capabilityDefinitions.map((definition) => ({
    ...definition,
    supported: Boolean(raw[definition.key]),
  }));
}

function normalizeTool(tool: ToolSeed): NormalizedTool {
  const riskLevel = deriveRiskLevel(tool);
  const sampleArguments = schemaPlaceholder(tool.inputSchema);

  return {
    id: tool.name,
    name: tool.name,
    title: tool.title ?? titleFromIdentifier(tool.name),
    description: tool.description ?? "No description was advertised for this tool.",
    riskLevel,
    inputSchema: tool.inputSchema,
    outputSchema: tool.outputSchema,
    schemaSummary: summarizeSchema(tool.inputSchema),
    annotations: buildToolAnnotations(tool),
    exampleUsage: buildToolUsage(tool.name, tool.description),
    exampleInvocation: {
      request: {
        jsonrpc: "2.0",
        method: "tools/call",
        params: {
          name: tool.name,
          arguments: sampleArguments,
        },
        id: 7,
      },
      response: {
        jsonrpc: "2.0",
        result: {
          content: [
            {
              type: "text",
              text: `Example result from ${tool.name}.`,
            },
          ],
        },
        id: 7,
      },
      reasoning: [
        "The model compares the user request against tool names and descriptions.",
        "It checks the input schema to see whether it has enough arguments to call the tool safely.",
        "It uses the tool response as grounded evidence for the final answer.",
      ],
    },
    explanation: {
      summary:
        "Tools are callable operations. They are the part of MCP that lets an agent ask another system to do something or retrieve something live.",
      whyAgentCares:
        "The model cares because tools turn a chat experience into a working product outcome such as searching, creating, sending, or computing.",
      standardBehavior:
        "Standard MCP behavior is to inspect the tool definition first, not to guess the arguments from vibes alone.",
    },
  };
}

function normalizeResource(resource: ResourceSeed): NormalizedResource {
  const mimeType = resource.mimeType ?? "application/octet-stream";
  const category = mimeType.includes("json")
    ? "JSON"
    : mimeType.includes("markdown")
      ? "Markdown"
      : mimeType.includes("text")
        ? "Text"
        : "Binary";

  return {
    id: resource.uri,
    uri: resource.uri,
    name: resource.name,
    title: resource.title ?? titleFromIdentifier(resource.name),
    description: resource.description ?? "No description was advertised for this resource.",
    mimeType,
    category,
    preview: resource.preview,
    explanation: {
      summary:
        "Resources give the agent context through URIs. They are usually the safest place to start when the model needs grounding.",
      whyAgentCares:
        "An agent uses resources to reduce hallucination risk before it takes an action or produces a confident answer.",
      standardBehavior:
        "A common pattern is read first, then tool call. Mature products make that sequence visible to users.",
    },
    exampleInvocation: {
      request: {
        jsonrpc: "2.0",
        method: "resources/read",
        params: {
          uri: resource.uri,
        },
        id: 11,
      },
      response: {
        jsonrpc: "2.0",
        result: {
          contents: [
            resource.preview?.kind === "json"
              ? {
                  uri: resource.uri,
                  mimeType,
                  text: typeof resource.preview.raw === "string"
                    ? resource.preview.raw
                    : JSON.stringify(resource.preview?.raw ?? { preview: "..." }, null, 2),
                }
              : {
                  uri: resource.uri,
                  mimeType,
                  text: resource.preview?.excerpt ?? "Preview not yet loaded for this resource.",
                },
          ],
        },
        id: 11,
      },
      reasoning: [
        "The model notices it needs more context than the user supplied.",
        "It reads a resource because reading is usually safer than immediately using a write-capable tool.",
        "It uses the returned content to improve the next decision or final answer.",
      ],
    },
  };
}

function normalizePrompt(prompt: PromptSeed): NormalizedPrompt {
  const argumentsList =
    prompt.arguments?.map((argument: PromptArgumentSeed) => ({
      name: argument.name,
      description: argument.description ?? "No description provided.",
      required: Boolean(argument.required),
    })) ?? [];

  return {
    id: prompt.name,
    name: prompt.name,
    title: prompt.title ?? titleFromIdentifier(prompt.name),
    description: prompt.description ?? "No description was advertised for this prompt.",
    arguments: argumentsList,
    renderedPreview: renderPromptPreview(prompt.name, argumentsList),
    explanation: {
      summary:
        "Prompts are reusable templates supplied by the server. They help steer the model through a known workflow without inventing the whole structure each time.",
      whyAgentCares:
        "The agent cares because prompt templates often capture institutional best practice for common tasks.",
      standardBehavior:
        "Prompts do not replace tools or resources. They complement them by shaping how the model thinks or writes.",
    },
    exampleInvocation: {
      request: {
        jsonrpc: "2.0",
        method: "prompts/get",
        params: {
          name: prompt.name,
          arguments: Object.fromEntries(
            argumentsList.map((argument: PromptArgumentSeed) => [
              argument.name,
              `example_${argument.name}`,
            ]),
          ),
        },
        id: 13,
      },
      response: {
        jsonrpc: "2.0",
        result: {
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: renderPromptPreview(prompt.name, argumentsList),
              },
            },
          ],
        },
        id: 13,
      },
      reasoning: [
        "The model recognizes a reusable workflow pattern.",
        "It asks the server for a prompt template instead of writing the full prompt structure from scratch.",
        "It combines that rendered prompt with the rest of the user context.",
      ],
    },
  };
}

function deriveRiskLevel(tool: ToolSeed) {
  if (tool.annotations?.readOnlyHint) {
    return "low";
  }

  if (tool.annotations?.destructiveHint) {
    return "high";
  }

  const lowered = `${tool.name} ${tool.description ?? ""}`.toLowerCase();

  if (/(delete|destroy|remove|send|create|write|update|deploy)/.test(lowered)) {
    return "high";
  }

  if (/(execute|run|trigger|publish|restart)/.test(lowered)) {
    return "medium";
  }

  return "low";
}

function buildToolAnnotations(tool: ToolSeed) {
  const annotations = [];

  if (tool.annotations?.readOnlyHint) {
    annotations.push("Advertised as read-only.");
  }

  if (tool.annotations?.destructiveHint) {
    annotations.push("Advertised as potentially destructive.");
  }

  if (tool.annotations?.idempotentHint) {
    annotations.push("Likely idempotent when repeated with the same input.");
  }

  if (tool.annotations?.openWorldHint) {
    annotations.push("May reach beyond a tightly controlled local context.");
  }

  if (annotations.length === 0) {
    annotations.push("No explicit safety annotations were advertised.");
  }

  return annotations;
}

function buildToolUsage(name: string, description?: string) {
  return description
    ? `Use ${name} when the user's intent clearly matches this description: ${description}`
    : `Use ${name} only after inspecting its schema and confirming the request fits.`;
}

function renderPromptPreview(
  name: string,
  argumentsList: Array<{ name: string; description: string; required: boolean }>,
) {
  const renderedArguments =
    argumentsList.length > 0
      ? argumentsList
          .map((argument) => `${argument.name}: {{${argument.name}}}`)
          .join("\n")
      : "No arguments required.";

  return `Prompt template: ${name}\n\n${renderedArguments}\n\nThe agent would fill these values before using the template.`;
}

function transportLabel(transport: TransportKind) {
  switch (transport) {
    case "streamable-http":
      return "Streamable HTTP";
    case "sse":
      return "HTTP + SSE";
    case "demo":
      return "Mock MCP session";
    default:
      return "Unknown transport";
  }
}
