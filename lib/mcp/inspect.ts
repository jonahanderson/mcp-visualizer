import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

import { createMockSnapshot } from "@/lib/mock/snapshot";
import { normalizeInspection } from "@/lib/normalize/snapshot";
import type {
  ConnectionError,
  ExplorerSnapshot,
  JsonObject,
  JsonSchemaShape,
  ResourcePreview,
  TraceEvent,
  TransportKind,
} from "@/lib/types";
import { parseStatusCode, safeJson, truncate } from "@/lib/utils";

const CLIENT_INFO = {
  name: "mcp-explorer",
  version: "0.1.0",
};

const REQUEST_TIMEOUT_MS = 12_000;

export async function inspectServer(url: string, useDemo = false): Promise<ExplorerSnapshot> {
  if (useDemo) {
    return createMockSnapshot();
  }

  const parsedUrl = validateRemoteUrl(url);
  const trace: TraceEvent[] = [];
  const warnings: string[] = [];
  const connection = await connectWithFallback(parsedUrl);

  try {
    const capabilities = connection.client.getServerCapabilities() ?? {};
    const serverInfo = connection.client.getServerVersion();
    const protocolVersion =
      "protocolVersion" in connection.transport
        ? connection.transport.protocolVersion ?? "unknown"
        : "unknown";

    pushTrace(trace, {
      method: "initialize",
      direction: "outgoing",
      type: "request",
      payload: {
        jsonrpc: "2.0",
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: CLIENT_INFO,
        },
        id: 1,
      },
      summary: "The client introduces itself and asks which capabilities the server supports.",
    });

    pushTrace(trace, {
      method: "initialize",
      direction: "incoming",
      type: "response",
      payload: {
        jsonrpc: "2.0",
        result: safeJson({
          protocolVersion,
          capabilities,
          serverInfo,
        }) as JsonObject,
        id: 1,
      },
      summary: "The server returns the protocol version, server metadata, and capability flags.",
    });

    const tools = capabilities.tools
      ? await listTools(connection.client, trace)
      : [];
    const resources = capabilities.resources
      ? await listResources(connection.client, trace)
      : [];
    const prompts = capabilities.prompts
      ? await listPrompts(connection.client, trace)
      : [];

    if (!capabilities.tools) {
      warnings.push("This server did not advertise the `tools` capability.");
    }

    if (!capabilities.resources) {
      warnings.push("This server did not advertise the `resources` capability.");
    }

    if (!capabilities.prompts) {
      warnings.push("This server did not advertise the `prompts` capability.");
    }

    return normalizeInspection({
      sourceUrl: parsedUrl.toString(),
      usingMock: false,
      transport: connection.transportKind,
      trace,
      warnings,
      serverInfo: {
        name: serverInfo?.name,
        version: serverInfo?.version,
        description: serverInfo?.description,
        websiteUrl: serverInfo?.websiteUrl,
      },
      protocolVersion,
      capabilities,
      tools,
      resources,
      prompts,
    });
  } finally {
    await connection.transport.close().catch(() => undefined);
  }
}

export async function fetchResourcePreview(
  url: string,
  uri: string,
): Promise<ResourcePreview> {
  const parsedUrl = validateRemoteUrl(url);
  const connection = await connectWithFallback(parsedUrl);

  try {
    const preview = await readResourcePreview(connection.client, uri, []);

    return (
      preview ?? {
        kind: "unavailable",
        excerpt:
          "The server listed this resource, but did not return inline content for a preview.",
      }
    );
  } finally {
    await connection.transport.close().catch(() => undefined);
  }
}

export function toConnectionError(error: unknown): ConnectionError {
  const message = getErrorMessage(error);
  const lowered = message.toLowerCase();
  const statusCode = parseStatusCode(message);

  if (lowered.includes("invalid url") || lowered.includes("must use http")) {
    return {
      kind: "invalid_url",
      title: "That URL does not look like a valid remote MCP endpoint",
      message: "Enter a full `http://` or `https://` URL for a remote MCP server.",
      likelyCause: "The address is missing a protocol or is not a valid URL.",
      nextStep: "Double-check the endpoint and try again with the full MCP server URL.",
      technicalDetails: message,
    };
  }

  if (lowered.includes("401") || lowered.includes("403") || lowered.includes("unauthorized")) {
    return {
      kind: "auth_required",
      title: "This server requires authentication",
      message: "The server rejected the connection before inspection could complete.",
      likelyCause: "The endpoint expects auth headers, OAuth, or another credential handshake.",
      nextStep: "Try a no-auth server for now or add auth support before reconnecting.",
      technicalDetails: message,
      statusCode,
    };
  }

  if (lowered.includes("404") || lowered.includes("not found")) {
    return {
      kind: "non_mcp_endpoint",
      title: "The URL responded, but it does not look like an MCP endpoint",
      message: "The app reached the server, but the endpoint did not behave like a usable MCP transport.",
      likelyCause: "The URL points to a website or API path instead of an MCP server endpoint.",
      nextStep: "Check the server docs and paste the dedicated MCP endpoint URL.",
      technicalDetails: message,
      statusCode,
    };
  }

  if (lowered.includes("timeout") || lowered.includes("aborted")) {
    return {
      kind: "timeout",
      title: "The server took too long to respond",
      message: "The handshake or one of the list requests timed out before the inspector finished.",
      likelyCause: "The server is slow, unreachable, or waiting on upstream systems.",
      nextStep: "Retry the request or try a faster known-good MCP server to verify the setup.",
      technicalDetails: message,
    };
  }

  if (
    lowered.includes("fetch failed") ||
    lowered.includes("econnrefused") ||
    lowered.includes("enotfound") ||
    lowered.includes("network")
  ) {
    return {
      kind: "unreachable",
      title: "The server could not be reached",
      message: "The app could not open a working connection to that host.",
      likelyCause: "The hostname is wrong, the server is offline, or the endpoint is not publicly reachable.",
      nextStep: "Verify the URL, confirm the server is online, and make sure the endpoint is reachable from this machine.",
      technicalDetails: message,
    };
  }

  if (
    lowered.includes("json") ||
    lowered.includes("parse") ||
    lowered.includes("unexpected token")
  ) {
    return {
      kind: "malformed_jsonrpc",
      title: "The endpoint responded, but not with valid MCP JSON-RPC",
      message: "The inspector received a response it could not parse as a valid MCP exchange.",
      likelyCause: "The server is returning HTML, plain JSON that is not MCP, or malformed JSON-RPC.",
      nextStep: "Inspect the raw endpoint response or confirm the server follows the MCP transport spec.",
      technicalDetails: message,
      statusCode,
    };
  }

  if (lowered.includes("transport") || lowered.includes("sse error")) {
    return {
      kind: "unsupported_transport",
      title: "The server did not accept a supported MCP transport",
      message: "The app tried the common remote transports, but neither completed successfully.",
      likelyCause: "The server expects a different transport or the endpoint is not configured for remote MCP.",
      nextStep: "Verify whether the server supports Streamable HTTP or legacy HTTP+SSE at this exact URL.",
      technicalDetails: message,
      statusCode,
    };
  }

  return {
    kind: "unknown",
    title: "The connection failed for an unexpected reason",
    message: "The app could not finish inspecting the server.",
    likelyCause: "The endpoint may be partially compatible, or a lower-level SDK/runtime error occurred.",
    nextStep: "Check the technical details and compare them against the server's MCP transport docs.",
    technicalDetails: message,
    statusCode,
  };
}

function validateRemoteUrl(url: string) {
  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Invalid URL");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Remote MCP URLs must use http:// or https://");
  }

  return parsed;
}

async function connectWithFallback(url: URL) {
  const fetchWithTimeout = createTimeoutFetch(REQUEST_TIMEOUT_MS);

  const streamTransport = new StreamableHTTPClientTransport(url, {
    fetch: fetchWithTimeout,
  });
  const streamClient = new Client(CLIENT_INFO);

  try {
    await streamClient.connect(streamTransport);
    return {
      client: streamClient,
      transport: streamTransport,
      transportKind: "streamable-http" as TransportKind,
    };
  } catch (streamError) {
    await streamTransport.close().catch(() => undefined);

    const sseTransport = new SSEClientTransport(url, {
      fetch: fetchWithTimeout,
    });
    const sseClient = new Client(CLIENT_INFO);

    try {
      await sseClient.connect(sseTransport);
      return {
        client: sseClient,
        transport: sseTransport,
        transportKind: "sse" as TransportKind,
      };
    } catch (sseError) {
      await sseTransport.close().catch(() => undefined);
      throw new Error(
        [
          `Streamable HTTP failed: ${getErrorMessage(streamError)}`,
          `SSE fallback failed: ${getErrorMessage(sseError)}`,
        ].join(" | "),
      );
    }
  }
}

async function listTools(
  client: Client,
  trace: TraceEvent[],
): Promise<
  Array<{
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
  }>
> {
  const requestId = nextRequestId(trace);

  pushTrace(trace, {
    method: "tools/list",
    direction: "outgoing",
    type: "request",
    payload: {
      jsonrpc: "2.0",
      method: "tools/list",
      params: {},
      id: requestId,
    },
    summary: "The client asks for all tool definitions exposed by the server.",
  });

  const result = await client.listTools();

  pushTrace(trace, {
    method: "tools/list",
    direction: "incoming",
    type: "response",
    payload: {
      jsonrpc: "2.0",
      result: safeJson(result) as JsonObject,
      id: requestId,
    },
    summary: "The server returns tool names, descriptions, schemas, and optional safety hints.",
  });

  return result.tools.map((tool) => ({
    name: tool.name,
    title: tool.title,
    description: tool.description,
    inputSchema: toSchema(tool.inputSchema),
    outputSchema: tool.outputSchema ? toSchema(tool.outputSchema) : undefined,
    annotations: tool.annotations,
  }));
}

async function listResources(
  client: Client,
  trace: TraceEvent[],
): Promise<
  Array<{
    uri: string;
    name: string;
    title?: string;
    description?: string;
    mimeType?: string;
    preview?: ResourcePreview;
  }>
> {
  const requestId = nextRequestId(trace);

  pushTrace(trace, {
    method: "resources/list",
    direction: "outgoing",
    type: "request",
    payload: {
      jsonrpc: "2.0",
      method: "resources/list",
      params: {},
      id: requestId,
    },
    summary: "The client asks which read-only resources are available for context.",
  });

  const result = await client.listResources();

  pushTrace(trace, {
    method: "resources/list",
    direction: "incoming",
    type: "response",
    payload: {
      jsonrpc: "2.0",
      result: safeJson(result) as JsonObject,
      id: requestId,
    },
    summary: "The server returns URI-addressable resources the agent can inspect.",
  });

  return result.resources.map((resource) => ({
    uri: resource.uri,
    name: resource.name,
    title: resource.title,
    description: resource.description,
    mimeType: resource.mimeType,
    preview: undefined,
  }));
}

async function listPrompts(client: Client, trace: TraceEvent[]) {
  const requestId = nextRequestId(trace);

  pushTrace(trace, {
    method: "prompts/list",
    direction: "outgoing",
    type: "request",
    payload: {
      jsonrpc: "2.0",
      method: "prompts/list",
      params: {},
      id: requestId,
    },
    summary: "The client asks for reusable prompt templates exposed by the server.",
  });

  const result = await client.listPrompts();

  pushTrace(trace, {
    method: "prompts/list",
    direction: "incoming",
    type: "response",
    payload: {
      jsonrpc: "2.0",
      result: safeJson(result) as JsonObject,
      id: requestId,
    },
    summary: "The server returns prompt templates and their arguments.",
  });

  return result.prompts.map((prompt) => ({
    name: prompt.name,
    title: prompt.title,
    description: prompt.description,
    arguments: prompt.arguments?.map((argument) => ({
      name: argument.name,
      description: argument.description,
      required: argument.required,
    })),
  }));
}

async function readResourcePreview(
  client: Client,
  uri: string,
  trace: TraceEvent[],
): Promise<ResourcePreview | undefined> {
  const requestId = nextRequestId(trace);

  pushTrace(trace, {
    method: "resources/read",
    direction: "outgoing",
    type: "request",
    payload: {
      jsonrpc: "2.0",
      method: "resources/read",
      params: { uri },
      id: requestId,
    },
    summary: "The client reads one resource so the UI can show a concrete preview.",
  });

  const result = await client.readResource({ uri });

  pushTrace(trace, {
    method: "resources/read",
    direction: "incoming",
    type: "response",
    payload: {
      jsonrpc: "2.0",
      result: safeJson(result) as JsonObject,
      id: requestId,
    },
    summary: "The server returns resource contents that the agent can use as grounded context.",
  });

  const first = result.contents[0];

  if (!first) {
    return undefined;
  }

  if ("text" in first) {
    const text = first.text;

    if (first.mimeType?.includes("json")) {
      try {
        return {
          kind: "json",
          excerpt: truncate(text, 240),
          raw: safeJson(JSON.parse(text)),
        };
      } catch {
        return {
          kind: "text",
          excerpt: truncate(text, 240),
          raw: text,
        };
      }
    }

    return {
      kind: "text",
      excerpt: truncate(text, 240),
      raw: text,
    };
  }

  return {
    kind: "binary",
    excerpt: "Binary content was returned, so the UI is showing metadata rather than inline text.",
  };
}

function pushTrace(
  trace: TraceEvent[],
  event: Omit<TraceEvent, "id" | "timestamp">,
) {
  trace.push({
    ...event,
    id: `${trace.length + 1}-${event.direction}`,
    timestamp: new Date().toISOString(),
  });
}

function nextRequestId(trace: TraceEvent[]) {
  return trace.filter((event) => event.type === "request").length + 1;
}

function createTimeoutFetch(timeoutMs: number): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(new Error("timeout")), timeoutMs);

    try {
      const signal = init?.signal
        ? AbortSignal.any([init.signal, controller.signal])
        : controller.signal;

      return await fetch(input, {
        ...init,
        signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  };
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

function toSchema(value: unknown): JsonSchemaShape {
  return safeJson(value) as JsonSchemaShape;
}
