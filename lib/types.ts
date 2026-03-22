export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;

export interface JsonObject {
  [key: string]: JsonValue;
}

export interface JsonArray extends Array<JsonValue> {}

export type RiskLevel = "low" | "medium" | "high";
export type Confidence = "low" | "medium" | "high";
export type TransportKind = "streamable-http" | "sse" | "demo" | "unknown";

export type ConnectionErrorKind =
  | "invalid_url"
  | "unreachable"
  | "non_mcp_endpoint"
  | "unsupported_transport"
  | "malformed_jsonrpc"
  | "missing_capabilities"
  | "auth_required"
  | "timeout"
  | "unknown";

export interface CapabilityCard {
  key: string;
  label: string;
  supported: boolean;
  detail: string;
  whyItMatters: string;
}

export interface JsonSchemaShape {
  type?: string;
  description?: string;
  properties?: Record<string, JsonSchemaShape>;
  required?: string[];
  enum?: string[];
  items?: JsonSchemaShape;
  default?: JsonValue;
  title?: string;
  [key: string]: unknown;
}

export interface ExampleInvocation {
  request: JsonObject;
  response: JsonObject;
  reasoning: string[];
}

export interface ExplanationPanel {
  summary: string;
  whyAgentCares: string;
  standardBehavior: string;
}

export interface NormalizedTool {
  id: string;
  name: string;
  title: string;
  description: string;
  riskLevel: RiskLevel;
  inputSchema: JsonSchemaShape;
  outputSchema?: JsonSchemaShape;
  schemaSummary: string[];
  annotations: string[];
  exampleUsage: string;
  exampleInvocation: ExampleInvocation;
  explanation: ExplanationPanel;
}

export interface ResourcePreview {
  kind: "text" | "json" | "binary" | "unavailable";
  excerpt: string;
  raw?: JsonValue | string;
}

export interface NormalizedResource {
  id: string;
  uri: string;
  name: string;
  title: string;
  description: string;
  mimeType: string;
  category: string;
  preview?: ResourcePreview;
  explanation: ExplanationPanel;
  exampleInvocation: ExampleInvocation;
}

export interface PromptArgument {
  name: string;
  description: string;
  required: boolean;
}

export interface NormalizedPrompt {
  id: string;
  name: string;
  title: string;
  description: string;
  arguments: PromptArgument[];
  renderedPreview: string;
  explanation: ExplanationPanel;
  exampleInvocation: ExampleInvocation;
}

export interface TraceEvent {
  id: string;
  timestamp: string;
  method: string;
  direction: "incoming" | "outgoing";
  type: "request" | "response" | "notification";
  payload: JsonObject;
  summary: string;
}

export interface ComparisonRow {
  concept: "Tool" | "Resource" | "Prompt";
  bestFor: string;
  whatAgentDoes: string;
  changesState: string;
  typicalShape: string;
}

export interface TeachStep {
  id: string;
  title: string;
  concept: string;
  body: string;
  takeaway: string;
}

export interface ExplorerServer {
  name: string;
  version: string;
  status: "connected" | "partial" | "error";
  protocolVersion: string;
  transportLabel: string;
  sourceUrl: string;
  description?: string;
  websiteUrl?: string;
  capabilities: CapabilityCard[];
  firstLook: string;
  whatIsStandard: string[];
  productOutcomes: string[];
}

export interface ExplorerSnapshot {
  id: string;
  inspectedAt: string;
  sourceUrl: string;
  usingMock: boolean;
  transport: TransportKind;
  warnings: string[];
  server: ExplorerServer;
  tools: NormalizedTool[];
  resources: NormalizedResource[];
  prompts: NormalizedPrompt[];
  trace: TraceEvent[];
  compareRows: ComparisonRow[];
  teachMe: TeachStep[];
  simulationExamples: string[];
}

export interface ConnectionError {
  kind: ConnectionErrorKind;
  title: string;
  message: string;
  likelyCause: string;
  nextStep: string;
  technicalDetails?: string;
  statusCode?: number;
}

export type ResourcePreviewApiResponse =
  | {
      ok: true;
      preview: ResourcePreview;
    }
  | {
      ok: false;
      error: ConnectionError;
    };

export type InspectionApiResponse =
  | {
      ok: true;
      snapshot: ExplorerSnapshot;
    }
  | {
      ok: false;
      error: ConnectionError;
      snapshot?: ExplorerSnapshot;
    };

export interface SimulationCandidate {
  id: string;
  label: string;
  type: "tool" | "resource" | "prompt";
  confidence: Confidence;
  score: number;
  why: string[];
  caution: string;
}

export interface AgentWalkthroughStep {
  id: string;
  title: string;
  detail: string;
  payload?: JsonValue;
}

export interface SimulationResult {
  candidates: SimulationCandidate[];
  summary: string;
  standardFlow: string[];
  walkthrough: AgentWalkthroughStep[];
}
