import { buildEducationalCallouts, buildCapabilityRecords } from "@/lib/education/content";
import { formatList, toTitleCase } from "@/lib/utils";
import type {
  ExampleInvocation,
  InspectionErrorInfo,
  InspectionResult,
  JsonObject,
  JsonValue,
  NormalizedPrompt,
  NormalizedResource,
  NormalizedResourceTemplate,
  NormalizedTool,
  PromptArgument,
  SchemaPropertySummary,
  ServerSummary,
  TraceEvent,
  TransportInfo,
} from "@/types/mcp";

export interface RawInspectionData {
  ok: boolean;
  targetUrl: string;
  inspectedAt: string;
  initializeResult?: JsonObject;
  transport: TransportInfo;
  trace: TraceEvent[];
  warnings: string[];
  errors: InspectionErrorInfo[];
  toolsRaw: JsonObject[];
  resourcesRaw: JsonObject[];
  resourceTemplatesRaw: JsonObject[];
  promptsRaw: JsonObject[];
}

function asObject(value: JsonValue | undefined): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : {};
}

function asArray(value: JsonValue | undefined): JsonValue[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: JsonValue | undefined, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function extractServerSummary(
  targetUrl: string,
  initializeResult?: JsonObject,
): ServerSummary {
  const serverInfo = asObject(initializeResult?.serverInfo);

  return {
    name: asString(serverInfo.name, targetUrl),
    title: asString(serverInfo.title) || undefined,
    version: asString(serverInfo.version) || undefined,
    description:
      asString(serverInfo.description) ||
      "No server description was provided during initialization.",
    instructions: asString(initializeResult?.instructions) || undefined,
    websiteUrl: asString(serverInfo.websiteUrl) || undefined,
  };
}

function summarizeSchema(schema: JsonObject): SchemaPropertySummary[] {
  const properties = asObject(schema.properties);
  const required = new Set(
    asArray(schema.required).filter((value): value is string => typeof value === "string"),
  );

  return Object.entries(properties).map(([name, value]) => {
    const property = asObject(value);
    const typeValue = property.type;
    const enumValues = asArray(property.enum).filter(
      (entry): entry is string | number => typeof entry === "string" || typeof entry === "number",
    );

    let type = "unknown";

    if (typeof typeValue === "string") {
      type = typeValue;
    } else if (Array.isArray(typeValue)) {
      type = typeValue.filter((entry): entry is string => typeof entry === "string").join(" | ");
    } else if (enumValues.length > 0) {
      type = `enum: ${enumValues.join(", ")}`;
    }

    return {
      name,
      type,
      required: required.has(name),
      description: asString(property.description) || undefined,
    };
  });
}

function createValueFromSchema(schema: JsonObject, depth = 0): JsonValue {
  if (depth > 2) {
    return "...";
  }

  const enumValues = asArray(schema.enum);
  if (enumValues.length > 0) {
    return enumValues[0] ?? null;
  }

  const type = schema.type;

  if (type === "string") {
    const format = asString(schema.format);
    if (format === "uri") {
      return "https://example.com/value";
    }
    if (format === "date-time") {
      return new Date().toISOString();
    }
    return "example";
  }

  if (type === "integer" || type === "number") {
    return 42;
  }

  if (type === "boolean") {
    return true;
  }

  if (type === "array") {
    return [createValueFromSchema(asObject(schema.items), depth + 1)];
  }

  const properties = asObject(schema.properties);
  if (type === "object" || Object.keys(properties).length > 0) {
    return Object.fromEntries(
      Object.entries(properties).map(([key, value]) => [key, createValueFromSchema(asObject(value), depth + 1)]),
    );
  }

  return "example";
}

function deriveToolRisk(raw: JsonObject): NormalizedTool["risk"] {
  const annotations = asObject(raw.annotations);
  const name = asString(raw.name).toLowerCase();
  const description = asString(raw.description).toLowerCase();
  const keywords = `${name} ${description}`;

  if (annotations.destructiveHint === true || /delete|destroy|remove|drop|purge|write/.test(keywords)) {
    return "high";
  }

  if (annotations.readOnlyHint === true || /list|read|get|fetch|search|find/.test(keywords)) {
    return "low";
  }

  return "medium";
}

function buildToolReason(name: string, description: string, schemaSummary: SchemaPropertySummary[]) {
  const requiredFields = schemaSummary.filter((field) => field.required).map((field) => field.name);
  const requiredSummary =
    requiredFields.length > 0
      ? `It expects ${formatList(requiredFields)} so the model has to gather those values before it can call the tool.`
      : "It does not advertise required fields, which makes it relatively easy for an agent to try.";

  return `${description || `${name} is available as a callable tool.`} ${requiredSummary}`;
}

function buildToolExample(raw: JsonObject, title: string, schema: JsonObject): ExampleInvocation {
  const sampleArguments = createValueFromSchema(schema);

  return {
    title: `Example ${title} tool call`,
    request: {
      jsonrpc: "2.0",
      id: "example-tool",
      method: "tools/call",
      params: {
        name: asString(raw.name),
        arguments: typeof sampleArguments === "object" && !Array.isArray(sampleArguments)
          ? sampleArguments
          : { value: sampleArguments },
      },
    },
    response: {
      jsonrpc: "2.0",
      id: "example-tool",
      result: {
        content: [
          {
            type: "text",
            text: `Example response from ${title}`,
          },
        ],
      },
    },
    reasoning: [
      "The agent compares the user's request with the tool name and description.",
      "It checks whether the required schema fields can be filled with grounded values.",
      "If the tool seems like the best fit, it sends a structured tools/call request.",
    ],
  };
}

function buildResourceExample(raw: JsonObject, title: string, uri: string): ExampleInvocation {
  return {
    title: `Example ${title} resource read`,
    request: {
      jsonrpc: "2.0",
      id: "example-resource",
      method: "resources/read",
      params: {
        uri,
      },
    },
    response: {
      jsonrpc: "2.0",
      id: "example-resource",
      result: {
        contents: [
          {
            uri,
            mimeType: asString(raw.mimeType, "text/plain"),
            text: `Example preview for ${title}`,
          },
        ],
      },
    },
    reasoning: [
      "An agent usually reads a resource when it needs context before answering or before taking an action.",
      "The URI tells the client exactly what piece of context it is requesting.",
      "The response often becomes grounded context for later reasoning or tool use.",
    ],
  };
}

function buildPromptExample(
  raw: JsonObject,
  title: string,
  args: PromptArgument[],
): ExampleInvocation {
  const argumentMap = Object.fromEntries(
    args.map((arg) => [arg.name, arg.required ? "example" : "optional-example"]),
  );

  return {
    title: `Example ${title} prompt render`,
    request: {
      jsonrpc: "2.0",
      id: "example-prompt",
      method: "prompts/get",
      params: {
        name: asString(raw.name),
        arguments: argumentMap,
      },
    },
    response: {
      jsonrpc: "2.0",
      id: "example-prompt",
      result: {
        description: asString(raw.description),
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Rendered prompt for ${title}`,
            },
          },
        ],
      },
    },
    reasoning: [
      "An agent or user may render a prompt when the server has a recommended template for a domain-specific workflow.",
      "The prompt arguments act like structured knobs that customize the template.",
      "The rendered prompt can then be inserted into a chat or multi-step task flow.",
    ],
  };
}

function normalizeTools(rawTools: JsonObject[]): NormalizedTool[] {
  return rawTools.map((raw) => {
    const inputSchema = asObject(raw.inputSchema);
    const schemaSummary = summarizeSchema(inputSchema);
    const title = asString(raw.title) || asString(asObject(raw.annotations).title) || asString(raw.name);
    const description = asString(raw.description) || "No tool description was provided.";

    return {
      kind: "tool",
      name: asString(raw.name),
      title,
      description,
      risk: deriveToolRisk(raw),
      whyAgentsUseIt: buildToolReason(title, description, schemaSummary),
      inputSchema,
      outputSchema: Object.keys(asObject(raw.outputSchema)).length > 0 ? asObject(raw.outputSchema) : undefined,
      annotations: asObject(raw.annotations),
      schemaSummary,
      example: buildToolExample(raw, title, inputSchema),
      raw,
    };
  });
}

function normalizeResources(rawResources: JsonObject[]): NormalizedResource[] {
  return rawResources.map((raw) => {
    const title = asString(raw.title) || asString(raw.name) || asString(raw.uri);
    const uri = asString(raw.uri);
    const mimeType = asString(raw.mimeType) || undefined;
    const category = mimeType?.split("/")[0] ?? "resource";

    return {
      kind: "resource",
      name: asString(raw.name) || uri,
      title,
      uri,
      description: asString(raw.description) || "No resource description was provided.",
      mimeType,
      size: typeof raw.size === "number" ? raw.size : undefined,
      category,
      whyAgentsUseIt:
        "Resources help an agent gather context safely because they are usually read-oriented and grounded by stable URIs.",
      example: buildResourceExample(raw, title, uri),
      raw,
    };
  });
}

function normalizeResourceTemplates(
  rawTemplates: JsonObject[],
): NormalizedResourceTemplate[] {
  return rawTemplates.map((raw) => {
    const title = asString(raw.title) || asString(raw.name) || asString(raw.uriTemplate);
    const uriTemplate = asString(raw.uriTemplate);
    const mimeType = asString(raw.mimeType) || undefined;
    const category = mimeType?.split("/")[0] ?? "template";

    return {
      kind: "resource-template",
      name: asString(raw.name) || uriTemplate,
      title,
      uriTemplate,
      description: asString(raw.description) || "No template description was provided.",
      mimeType,
      category,
      whyAgentsUseIt:
        "Resource templates tell an agent how to construct a valid resource URI when the exact target varies by argument or identifier.",
      example: buildResourceExample(
        raw,
        title,
        uriTemplate.replace(/\{[^}]+\}/g, "example"),
      ),
      raw,
    };
  });
}

function buildPromptArguments(raw: JsonObject): PromptArgument[] {
  return asArray(raw.arguments).map((entry) => {
    const arg = asObject(entry);
    return {
      name: asString(arg.name),
      title: asString(arg.title) || undefined,
      description: asString(arg.description) || undefined,
      required: arg.required === true,
    };
  });
}

function normalizePrompts(rawPrompts: JsonObject[]): NormalizedPrompt[] {
  return rawPrompts.map((raw) => {
    const title = asString(raw.title) || asString(raw.name);
    const args = buildPromptArguments(raw);
    const requiredArgs = args.filter((arg) => arg.required).map((arg) => arg.name);

    return {
      kind: "prompt",
      name: asString(raw.name),
      title,
      description: asString(raw.description) || "No prompt description was provided.",
      whyAgentsUseIt:
        requiredArgs.length > 0
          ? `This prompt becomes useful once the client can provide ${formatList(requiredArgs)}.`
          : "This prompt can be rendered immediately because it has no required arguments.",
      arguments: args,
      exampleRenderedPrompt:
        requiredArgs.length > 0
          ? `Prompt "${title}" rendered with example values for ${formatList(requiredArgs)}.`
          : `Prompt "${title}" rendered without extra arguments.`,
      example: buildPromptExample(raw, title, args),
      raw,
    };
  });
}

export function normalizeInspection(raw: RawInspectionData): InspectionResult {
  const initializeResult = raw.initializeResult ?? {};
  const capabilities = asObject(initializeResult.capabilities);
  const tools = normalizeTools(raw.toolsRaw);
  const resources = normalizeResources(raw.resourcesRaw);
  const resourceTemplates = normalizeResourceTemplates(raw.resourceTemplatesRaw);
  const prompts = normalizePrompts(raw.promptsRaw);

  return {
    ok: raw.ok,
    targetUrl: raw.targetUrl,
    inspectedAt: raw.inspectedAt,
    server: extractServerSummary(raw.targetUrl, initializeResult),
    transport: raw.transport,
    capabilities: buildCapabilityRecords(capabilities, {
      tools: tools.length,
      resources: resources.length,
      templates: resourceTemplates.length,
      prompts: prompts.length,
    }),
    tools,
    resources,
    resourceTemplates,
    prompts,
    trace: raw.trace,
    warnings: raw.warnings,
    errors: raw.errors,
    education: buildEducationalCallouts(),
  };
}

export function createEmptyInspection(
  targetUrl: string,
  error: InspectionErrorInfo,
  trace: TraceEvent[] = [],
): InspectionResult {
  return {
    ok: false,
    targetUrl,
    inspectedAt: new Date().toISOString(),
    server: {
      name: targetUrl,
      description: "Inspection did not reach a usable initialize result.",
    },
    transport: {
      mode: "unknown",
      serverSentEvents: false,
      notes: [],
    },
    capabilities: [],
    tools: [],
    resources: [],
    resourceTemplates: [],
    prompts: [],
    trace,
    warnings: [],
    errors: [error],
    education: buildEducationalCallouts(),
  };
}
