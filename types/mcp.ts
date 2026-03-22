export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
export type JsonObject = { [key: string]: JsonValue | undefined };

export interface JsonRpcError {
  code: number;
  message: string;
  data?: JsonValue;
}

export interface TraceEvent {
  id: string;
  label: string;
  direction: "request" | "response" | "notification" | "status";
  method?: string;
  transport: "streamable-http" | "legacy-sse" | "unknown";
  timestamp: string;
  durationMs?: number;
  status: "ok" | "warning" | "error" | "info";
  payload: JsonValue | null;
  explanation: string;
}

export interface CapabilityRecord {
  key: string;
  supported: boolean;
  badge: string;
  description: string;
  whyItMatters: string;
  details?: string[];
}

export interface SchemaPropertySummary {
  name: string;
  type: string;
  required: boolean;
  description?: string;
}

export interface ExampleInvocation {
  title: string;
  request: JsonValue;
  response: JsonValue;
  reasoning: string[];
}

export interface NormalizedTool {
  kind: "tool";
  name: string;
  title: string;
  description: string;
  risk: "low" | "medium" | "high";
  whyAgentsUseIt: string;
  inputSchema: JsonObject;
  outputSchema?: JsonObject;
  annotations: JsonObject;
  schemaSummary: SchemaPropertySummary[];
  example: ExampleInvocation;
  raw: JsonObject;
}

export interface NormalizedResource {
  kind: "resource";
  name: string;
  title: string;
  uri: string;
  description: string;
  mimeType?: string;
  size?: number;
  category: string;
  whyAgentsUseIt: string;
  example: ExampleInvocation;
  raw: JsonObject;
}

export interface NormalizedResourceTemplate {
  kind: "resource-template";
  name: string;
  title: string;
  uriTemplate: string;
  description: string;
  mimeType?: string;
  category: string;
  whyAgentsUseIt: string;
  example: ExampleInvocation;
  raw: JsonObject;
}

export interface PromptArgument {
  name: string;
  title?: string;
  description?: string;
  required: boolean;
}

export interface NormalizedPrompt {
  kind: "prompt";
  name: string;
  title: string;
  description: string;
  whyAgentsUseIt: string;
  arguments: PromptArgument[];
  exampleRenderedPrompt: string;
  example: ExampleInvocation;
  raw: JsonObject;
}

export interface InspectionErrorInfo {
  code:
    | "invalid_url"
    | "unreachable"
    | "non_mcp"
    | "unsupported_transport"
    | "malformed_response"
    | "missing_capabilities"
    | "auth_required"
    | "timeout"
    | "unknown";
  title: string;
  explanation: string;
  likelyCause: string;
  nextStep: string;
  detail?: string;
}

export interface TransportInfo {
  mode: "streamable-http" | "legacy-sse" | "unknown";
  protocolVersion?: string;
  sessionId?: string;
  contentType?: string;
  serverSentEvents: boolean;
  notes: string[];
}

export interface ServerSummary {
  name: string;
  title?: string;
  version?: string;
  description?: string;
  instructions?: string;
  websiteUrl?: string;
}

export interface EducationalCallouts {
  overview: string;
  tools: string;
  resources: string;
  prompts: string;
  schemas: string;
  lifecycle: string[];
  failures: string[];
}

export interface InspectionResult {
  ok: boolean;
  targetUrl: string;
  inspectedAt: string;
  server: ServerSummary;
  transport: TransportInfo;
  capabilities: CapabilityRecord[];
  tools: NormalizedTool[];
  resources: NormalizedResource[];
  resourceTemplates: NormalizedResourceTemplate[];
  prompts: NormalizedPrompt[];
  trace: TraceEvent[];
  warnings: string[];
  errors: InspectionErrorInfo[];
  education: EducationalCallouts;
}

export interface HistoryItem {
  targetUrl: string;
  name: string;
  title?: string;
  inspectedAt: string;
  status: "ok" | "error";
}
