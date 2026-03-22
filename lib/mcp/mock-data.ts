import { normalizeInspection } from "@/lib/mcp/normalize";
import type { JsonObject } from "@/types/mcp";

export function createMockInspection(targetUrl = "mock://weather-lab") {
  const initializeResult: JsonObject = {
    protocolVersion: "2025-11-25",
    serverInfo: {
      name: "weather-lab",
      title: "Weather Lab Demo Server",
      version: "1.3.2",
      description:
        "A teaching server that exposes tools, resources, and prompts related to weather analysis.",
      websiteUrl: "https://example.com/weather-lab",
    },
    instructions:
      "Use this server to compare quick weather lookups, forecast summaries, and operational prompts.",
    capabilities: {
      tools: {
        listChanged: true,
      },
      resources: {
        subscribe: true,
        listChanged: true,
      },
      prompts: {
        listChanged: true,
      },
      logging: {},
      completions: {},
    },
  };

  return normalizeInspection({
    ok: true,
    targetUrl,
    inspectedAt: new Date().toISOString(),
    initializeResult,
    transport: {
      mode: "streamable-http",
      protocolVersion: "2025-11-25",
      serverSentEvents: false,
      contentType: "application/json",
      notes: [
        "This is a local mock inspection used for onboarding and development.",
      ],
    },
    warnings: [],
    errors: [],
    toolsRaw: [
      {
        name: "get_current_weather",
        title: "Get Current Weather",
        description:
          "Fetch the latest observed weather for a city or lat/lng pair.",
        inputSchema: {
          type: "object",
          required: ["location"],
          properties: {
            location: {
              type: "string",
              description: "City name or coordinate pair.",
            },
            units: {
              type: "string",
              enum: ["metric", "imperial"],
              description: "Temperature unit preference.",
            },
          },
        },
        annotations: {
          readOnlyHint: true,
          title: "Get Current Weather",
        },
      },
      {
        name: "compare_forecasts",
        title: "Compare Forecasts",
        description:
          "Compare a short-term and long-term forecast for the same location.",
        inputSchema: {
          type: "object",
          required: ["location", "days"],
          properties: {
            location: {
              type: "string",
            },
            days: {
              type: "integer",
              description: "How many upcoming days to compare.",
            },
          },
        },
        annotations: {
          readOnlyHint: true,
        },
      },
      {
        name: "store_weather_note",
        title: "Store Weather Note",
        description:
          "Save an operational note for a specific forecast or incident.",
        inputSchema: {
          type: "object",
          required: ["location", "note"],
          properties: {
            location: {
              type: "string",
            },
            note: {
              type: "string",
            },
            severity: {
              type: "string",
              enum: ["low", "medium", "high"],
            },
          },
        },
        annotations: {
          destructiveHint: false,
        },
      },
    ],
    resourcesRaw: [
      {
        uri: "weather://stations/active",
        name: "active_stations",
        title: "Active Stations",
        description: "A live list of weather stations currently reporting.",
        mimeType: "application/json",
      },
      {
        uri: "weather://alerts/northeast",
        name: "regional_alerts",
        title: "Northeast Alerts",
        description: "Current weather alerts for the northeastern region.",
        mimeType: "application/json",
      },
    ],
    resourceTemplatesRaw: [
      {
        name: "city_history",
        title: "City History",
        uriTemplate: "weather://history/{city}/{date}",
        description: "Historical observations for a city on a given date.",
        mimeType: "application/json",
      },
    ],
    promptsRaw: [
      {
        name: "brief_weather_report",
        title: "Brief Weather Report",
        description:
          "Generate a concise weather briefing for an operations team.",
        arguments: [
          {
            name: "location",
            description: "Which area to brief.",
            required: true,
          },
          {
            name: "audience",
            description: "The audience receiving the report.",
            required: false,
          },
        ],
      },
      {
        name: "storm_readiness_checklist",
        title: "Storm Readiness Checklist",
        description:
          "Generate a readiness checklist based on forecast severity.",
        arguments: [
          {
            name: "severity",
            required: true,
          },
        ],
      },
    ],
    trace: [
      {
        id: "mock-initialize-request",
        label: "Initialize request",
        direction: "request",
        method: "initialize",
        transport: "streamable-http",
        timestamp: new Date().toISOString(),
        status: "ok",
        payload: {
          jsonrpc: "2.0",
          id: "1",
          method: "initialize",
        },
        explanation:
          "The client begins by negotiating protocol version and capabilities.",
      },
      {
        id: "mock-initialize-response",
        label: "Initialize response",
        direction: "response",
        method: "initialize",
        transport: "streamable-http",
        timestamp: new Date().toISOString(),
        durationMs: 42,
        status: "ok",
        payload: {
          jsonrpc: "2.0",
          id: "1",
          result: initializeResult,
        },
        explanation:
          "The server reports its metadata and the capability surfaces the client can now inspect.",
      },
    ],
  });
}
