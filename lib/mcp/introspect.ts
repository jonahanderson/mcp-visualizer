import { buildInspectionError } from "@/lib/mcp/errors";
import { createMockInspection } from "@/lib/mcp/mock-data";
import { createEmptyInspection, normalizeInspection } from "@/lib/mcp/normalize";
import {
  DEFAULT_TIMEOUT_MS,
  MAX_PAGINATION_PAGES,
  MCP_CLIENT_CAPABILITIES,
  MCP_CLIENT_INFO,
  SUPPORTED_PROTOCOL_VERSIONS,
} from "@/lib/mcp/protocol";
import type {
  InspectionResult,
  JsonObject,
  JsonRpcError,
  JsonValue,
  TraceEvent,
  TransportInfo,
} from "@/types/mcp";

interface RpcResult {
  status: number;
  contentType: string;
  payload: JsonValue | null;
  rawText: string;
  durationMs: number;
  sessionId?: string;
  usedSse: boolean;
}

function createTraceEvent(
  input: Omit<TraceEvent, "id" | "timestamp">,
): TraceEvent {
  return {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    ...input,
  };
}

function isJsonObject(value: JsonValue | null): value is JsonObject {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseSseText(rawText: string): JsonValue[] {
  const blocks = rawText.split(/\n\n+/);
  const parsed: JsonValue[] = [];

  for (const block of blocks) {
    const dataLines = block
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.replace(/^data:\s?/, ""))
      .join("\n")
      .trim();

    if (!dataLines) {
      continue;
    }

    try {
      parsed.push(JSON.parse(dataLines) as JsonValue);
    } catch {
      parsed.push(dataLines);
    }
  }

  return parsed;
}

async function parseRpcResponse(response: Response): Promise<RpcResult> {
  const startedAt = Date.now();
  const contentType = response.headers.get("content-type") ?? "";
  const rawText = await response.text();
  const durationMs = Date.now() - startedAt;
  const sessionId = response.headers.get("MCP-Session-Id") ?? undefined;

  if (contentType.includes("application/json")) {
    try {
      return {
        status: response.status,
        contentType,
        payload: JSON.parse(rawText) as JsonValue,
        rawText,
        durationMs,
        sessionId,
        usedSse: false,
      };
    } catch {
      return {
        status: response.status,
        contentType,
        payload: null,
        rawText,
        durationMs,
        sessionId,
        usedSse: false,
      };
    }
  }

  if (contentType.includes("text/event-stream")) {
    const events = parseSseText(rawText);
    const payload =
      events.find((value) => isJsonObject(value) && ("result" in value || "error" in value)) ??
      events.at(-1) ??
      null;

    return {
      status: response.status,
      contentType,
      payload,
      rawText,
      durationMs,
      sessionId,
      usedSse: true,
    };
  }

  return {
    status: response.status,
    contentType,
    payload: null,
    rawText,
    durationMs,
    sessionId,
    usedSse: false,
  };
}

async function rpcRequest(params: {
  targetUrl: string;
  protocolVersion: string;
  sessionId?: string;
  method: string;
  rpcParams?: JsonObject;
  trace: TraceEvent[];
  notification?: boolean;
}): Promise<RpcResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  const id = params.notification ? undefined : crypto.randomUUID();
  const payload = {
    jsonrpc: "2.0",
    ...(id ? { id } : {}),
    method: params.method,
    ...(params.rpcParams ? { params: params.rpcParams } : {}),
  };

  params.trace.push(
    createTraceEvent({
      label: params.notification
        ? `${params.method} notification`
        : `${params.method} request`,
      direction: params.notification ? "notification" : "request",
      method: params.method,
      transport: "streamable-http",
      status: "info",
      payload,
      explanation: params.notification
        ? "Notifications advance the MCP lifecycle without expecting a direct JSON-RPC result."
        : "This JSON-RPC request is part of the inspection flow.",
    }),
  );

  try {
    const response = await fetch(params.targetUrl, {
      method: "POST",
      headers: {
        Accept: "application/json, text/event-stream",
        "Content-Type": "application/json",
        "MCP-Protocol-Version": params.protocolVersion,
        ...(params.sessionId ? { "MCP-Session-Id": params.sessionId } : {}),
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: "no-store",
    });

    const result = await parseRpcResponse(response);

    params.trace.push(
      createTraceEvent({
        label: `${params.method} response`,
        direction: "response",
        method: params.method,
        transport: "streamable-http",
        durationMs: result.durationMs,
        status:
          response.ok || response.status === 202
            ? "ok"
            : response.status === 401 || response.status === 403
              ? "warning"
              : "error",
        payload:
          result.payload ??
          ({
            status: response.status,
            contentType: result.contentType,
            rawText: result.rawText.slice(0, 4000),
          } satisfies JsonObject),
        explanation:
          params.method === "initialize"
            ? "Initialization is where the server tells the client what it supports."
            : "This response shows what the server returned for the requested MCP method.",
      }),
    );

    return result;
  } finally {
    clearTimeout(timeout);
  }
}

async function detectLegacyTransport(targetUrl: string): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4_000);

  try {
    const response = await fetch(targetUrl, {
      method: "GET",
      headers: {
        Accept: "text/event-stream",
      },
      signal: controller.signal,
      cache: "no-store",
    });

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/event-stream")) {
      return false;
    }

    const text = await response.text();
    return /event:\s*endpoint/i.test(text);
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

function extractRpcError(payload: JsonValue | null): JsonRpcError | null {
  if (!isJsonObject(payload)) {
    return null;
  }

  const error = payload.error;
  if (error && typeof error === "object" && !Array.isArray(error)) {
    const typedError = error as JsonObject;
    if (typeof typedError.code === "number" && typeof typedError.message === "string") {
      return {
        code: typedError.code,
        message: typedError.message,
        data: typedError.data,
      };
    }
  }

  return null;
}

function extractInitializeResult(payload: JsonValue | null): JsonObject | null {
  if (!isJsonObject(payload) || !isJsonObject(payload.result ?? null)) {
    return null;
  }

  return payload.result as JsonObject;
}

async function listPaginated(params: {
  targetUrl: string;
  protocolVersion: string;
  sessionId?: string;
  method: string;
  resultKey: string;
  trace: TraceEvent[];
}): Promise<JsonObject[]> {
  const items: JsonObject[] = [];
  let cursor: string | undefined;
  let pageCount = 0;

  while (pageCount < MAX_PAGINATION_PAGES) {
    const result = await rpcRequest({
      targetUrl: params.targetUrl,
      protocolVersion: params.protocolVersion,
      sessionId: params.sessionId,
      method: params.method,
      rpcParams: cursor ? ({ cursor } satisfies JsonObject) : undefined,
      trace: params.trace,
    });

    if (result.status === 401 || result.status === 403) {
      throw buildInspectionError("auth_required");
    }

    if (!isJsonObject(result.payload) || !isJsonObject(result.payload.result ?? null)) {
      break;
    }

    const page = result.payload.result as JsonObject;
    const entries = page[params.resultKey];
    if (Array.isArray(entries)) {
      items.push(
        ...entries.filter(
          (entry): entry is JsonObject =>
            Boolean(entry) && typeof entry === "object" && !Array.isArray(entry),
        ),
      );
    }

    cursor = typeof page.nextCursor === "string" ? page.nextCursor : undefined;
    pageCount += 1;

    if (!cursor) {
      break;
    }
  }

  return items;
}

export async function inspectServer(targetUrl: string): Promise<InspectionResult> {
  if (targetUrl.startsWith("mock://")) {
    return createMockInspection(targetUrl);
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(targetUrl);
  } catch (error) {
    return createEmptyInspection(
      targetUrl,
      buildInspectionError("invalid_url", error instanceof Error ? error.message : undefined),
    );
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    return createEmptyInspection(targetUrl, buildInspectionError("invalid_url"));
  }

  const trace: TraceEvent[] = [];
  const warnings: string[] = [];
  const inspectedAt = new Date().toISOString();

  try {
    let initializeResult: JsonObject | null = null;
    let sessionId: string | undefined;
    let negotiatedProtocolVersion: string = SUPPORTED_PROTOCOL_VERSIONS[0];
    let contentType: string | undefined;
    let usedSse = false;
    let lastErrorDetail = "";

    for (const version of SUPPORTED_PROTOCOL_VERSIONS) {
      const response = await rpcRequest({
        targetUrl,
        protocolVersion: version,
        method: "initialize",
        rpcParams: {
          protocolVersion: version,
          capabilities: MCP_CLIENT_CAPABILITIES,
          clientInfo: MCP_CLIENT_INFO,
        },
        trace,
      });

      contentType = response.contentType;
      usedSse = usedSse || response.usedSse;

      if (response.status === 401 || response.status === 403) {
        return createEmptyInspection(targetUrl, buildInspectionError("auth_required"), trace);
      }

      if (response.status >= 400 && [400, 404, 405].includes(response.status)) {
        lastErrorDetail = `HTTP ${response.status}`;
        continue;
      }

      const rpcError = extractRpcError(response.payload);
      if (rpcError) {
        lastErrorDetail = rpcError.message;
        const supported = Array.isArray((rpcError.data as JsonObject | undefined)?.supported)
          ? ((rpcError.data as JsonObject).supported as JsonValue[])
              .filter((value): value is string => typeof value === "string")
          : [];

        if (rpcError.message.toLowerCase().includes("unsupported protocol version") && supported.length > 0) {
          if (!SUPPORTED_PROTOCOL_VERSIONS.includes(supported[0] as (typeof SUPPORTED_PROTOCOL_VERSIONS)[number])) {
            break;
          }
          continue;
        }
      }

      initializeResult = extractInitializeResult(response.payload);
      if (initializeResult) {
        negotiatedProtocolVersion =
          typeof initializeResult.protocolVersion === "string"
            ? initializeResult.protocolVersion
            : version;
        sessionId = response.sessionId;
        break;
      }
    }

    if (!initializeResult) {
      const isLegacy = await detectLegacyTransport(targetUrl);
      if (isLegacy) {
        return createEmptyInspection(
          targetUrl,
          buildInspectionError("unsupported_transport", "Legacy HTTP+SSE endpoint detected."),
          trace,
        );
      }

      return createEmptyInspection(
        targetUrl,
        buildInspectionError(
          contentType && !contentType.includes("json")
            ? "non_mcp"
            : "malformed_response",
          lastErrorDetail || contentType,
        ),
        trace,
      );
    }

    const capabilities =
      initializeResult.capabilities &&
      typeof initializeResult.capabilities === "object" &&
      !Array.isArray(initializeResult.capabilities)
        ? (initializeResult.capabilities as JsonObject)
        : {};

    if (Object.keys(capabilities).length === 0) {
      warnings.push("The server initialized successfully but did not advertise any capabilities.");
    }

    const transport: TransportInfo = {
      mode: "streamable-http",
      protocolVersion: negotiatedProtocolVersion,
      sessionId,
      contentType,
      serverSentEvents: usedSse,
      notes: [
        sessionId
          ? "This server assigned an MCP session ID, so subsequent requests stay in the same logical session."
          : "This server did not assign a session ID during initialization.",
      ],
    };

    await rpcRequest({
      targetUrl,
      protocolVersion: negotiatedProtocolVersion,
      sessionId,
      method: "notifications/initialized",
      trace,
      notification: true,
    });

    const hasTools = capabilities.tools !== undefined;
    const hasResources = capabilities.resources !== undefined;
    const hasPrompts = capabilities.prompts !== undefined;

    const toolsRaw = hasTools
      ? await listPaginated({
          targetUrl,
          protocolVersion: negotiatedProtocolVersion,
          sessionId,
          method: "tools/list",
          resultKey: "tools",
          trace,
        })
      : [];

    const resourcesRaw = hasResources
      ? await listPaginated({
          targetUrl,
          protocolVersion: negotiatedProtocolVersion,
          sessionId,
          method: "resources/list",
          resultKey: "resources",
          trace,
        })
      : [];

    const resourceTemplatesRaw = hasResources
      ? await listPaginated({
          targetUrl,
          protocolVersion: negotiatedProtocolVersion,
          sessionId,
          method: "resources/templates/list",
          resultKey: "resourceTemplates",
          trace,
        }).catch(() => {
          warnings.push(
            "The server advertised resources but did not return resource templates, which is allowed.",
          );
          return [];
        })
      : [];

    const promptsRaw = hasPrompts
      ? await listPaginated({
          targetUrl,
          protocolVersion: negotiatedProtocolVersion,
          sessionId,
          method: "prompts/list",
          resultKey: "prompts",
          trace,
        })
      : [];

    return normalizeInspection({
      ok: true,
      targetUrl,
      inspectedAt,
      initializeResult,
      transport,
      trace,
      warnings,
      errors: [],
      toolsRaw,
      resourcesRaw,
      resourceTemplatesRaw,
      promptsRaw,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      "title" in error
    ) {
      return createEmptyInspection(targetUrl, error as ReturnType<typeof buildInspectionError>, trace);
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      return createEmptyInspection(targetUrl, buildInspectionError("timeout"), trace);
    }

    if (error instanceof TypeError) {
      return createEmptyInspection(
        targetUrl,
        buildInspectionError("unreachable", error.message),
        trace,
      );
    }

    return createEmptyInspection(
      targetUrl,
      buildInspectionError("unknown", error instanceof Error ? error.message : undefined),
      trace,
    );
  }
}
