import { normalizeInspection } from "@/lib/normalize/snapshot";
import type { ExplorerSnapshot } from "@/lib/types";

export function createMockSnapshot(): ExplorerSnapshot {
  return normalizeInspection({
    sourceUrl: "https://mcp.acme.dev/v1",
    usingMock: true,
    transport: "demo",
    serverInfo: {
      name: "acme-mcp-server",
      version: "1.4.2",
      description:
        "A teaching-friendly mock server that exposes search, support, analytics, and writing helpers.",
      websiteUrl: "https://mcp.acme.dev",
    },
    protocolVersion: "2025-03-26",
    capabilities: {
      tools: { listChanged: true },
      resources: { subscribe: false, listChanged: true },
      prompts: { listChanged: true },
      logging: {},
      tasks: {},
    },
    tools: [
      {
        name: "search_documents",
        description:
          "Search indexed product, policy, and support documents using keyword and semantic retrieval.",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "The user question or search string." },
            limit: { type: "number", description: "Maximum number of results to return.", default: 5 },
            category: { type: "string", description: "Optional category such as docs, policy, or support." },
          },
          required: ["query"],
        },
        annotations: {
          readOnlyHint: true,
        },
      },
      {
        name: "create_ticket",
        description:
          "Create a new support ticket in the issue tracker for a customer or internal team.",
        inputSchema: {
          type: "object",
          properties: {
            title: { type: "string", description: "Short summary of the issue." },
            body: { type: "string", description: "Detailed description of the issue." },
            priority: {
              type: "string",
              enum: ["low", "medium", "high", "critical"],
              description: "Ticket priority.",
            },
            assignee: { type: "string", description: "Optional teammate username." },
          },
          required: ["title", "body"],
        },
        annotations: {
          destructiveHint: true,
        },
      },
      {
        name: "execute_query",
        description: "Run a read-only SQL query against the analytics warehouse.",
        inputSchema: {
          type: "object",
          properties: {
            sql: { type: "string", description: "The SQL statement to execute." },
            warehouse: { type: "string", description: "Target warehouse name." },
            timeout_ms: { type: "number", description: "Optional query timeout in milliseconds.", default: 5000 },
          },
          required: ["sql"],
        },
        annotations: {
          openWorldHint: true,
        },
      },
      {
        name: "send_email",
        description: "Send an email through the organization's notification service.",
        inputSchema: {
          type: "object",
          properties: {
            to: { type: "string", description: "Primary recipient email address." },
            subject: { type: "string", description: "Email subject line." },
            body: { type: "string", description: "Email body content." },
            cc: { type: "array", items: { type: "string" }, description: "Optional CC recipients." },
          },
          required: ["to", "subject", "body"],
        },
        annotations: {
          destructiveHint: true,
        },
      },
    ],
    resources: [
      {
        uri: "docs://company/handbook",
        name: "Company Handbook",
        description: "Policy, onboarding, and process documentation for the whole company.",
        mimeType: "text/markdown",
        preview: {
          kind: "text",
          excerpt:
            "# Company Handbook\n\n## Support Escalation\nUse a ticket for product issues and document the customer impact before paging engineering.",
        },
      },
      {
        uri: "db://analytics/schema",
        name: "Analytics Schema",
        description: "JSON schema for the analytics warehouse tables and fields.",
        mimeType: "application/json",
        preview: {
          kind: "json",
          excerpt: "{\n  \"tables\": [\"orders\", \"events\", \"tickets\"]\n}",
          raw: {
            tables: ["orders", "events", "tickets"],
            owner: "analytics",
          },
        },
      },
      {
        uri: "config://app/settings",
        name: "Application Settings",
        description: "Runtime configuration exposed as read-only environment state.",
        mimeType: "application/json",
      },
    ],
    prompts: [
      {
        name: "summarize_document",
        description: "Generate a concise summary of a document or handbook section.",
        arguments: [
          { name: "document_uri", description: "URI of the document to summarize.", required: true },
          { name: "max_length", description: "Optional summary length in words.", required: false },
        ],
      },
      {
        name: "draft_response",
        description: "Draft a reply to a customer inquiry using the company's support tone.",
        arguments: [
          { name: "inquiry", description: "The customer message.", required: true },
          { name: "tone", description: "Optional tone such as empathetic or technical.", required: false },
        ],
      },
      {
        name: "analyze_data",
        description: "Guide the model through a small analytics interpretation workflow.",
        arguments: [
          { name: "question", description: "The business question to answer.", required: true },
          { name: "dataset", description: "Relevant dataset or URI.", required: true },
        ],
      },
    ],
    trace: [
      {
        id: "1-request",
        timestamp: "2026-03-22T10:00:00.000Z",
        direction: "outgoing",
        type: "request",
        method: "initialize",
        payload: {
          jsonrpc: "2.0",
          method: "initialize",
          params: {
            protocolVersion: "2025-03-26",
            capabilities: {},
            clientInfo: {
              name: "mcp-explorer",
              version: "0.1.0",
            },
          },
          id: 1,
        },
        summary: "The client introduces itself and asks which MCP features the server supports.",
      },
      {
        id: "1-response",
        timestamp: "2026-03-22T10:00:00.120Z",
        direction: "incoming",
        type: "response",
        method: "initialize",
        payload: {
          jsonrpc: "2.0",
          result: {
            protocolVersion: "2025-03-26",
            capabilities: {
              tools: {},
              resources: {},
              prompts: {},
              logging: {},
            },
            serverInfo: {
              name: "acme-mcp-server",
              version: "1.4.2",
            },
          },
          id: 1,
        },
        summary: "The server returns its protocol version, capabilities, and metadata.",
      },
      {
        id: "2-request",
        timestamp: "2026-03-22T10:00:00.200Z",
        direction: "outgoing",
        type: "request",
        method: "tools/list",
        payload: {
          jsonrpc: "2.0",
          method: "tools/list",
          params: {},
          id: 2,
        },
        summary: "The client asks for the full tool catalog.",
      },
      {
        id: "2-response",
        timestamp: "2026-03-22T10:00:00.260Z",
        direction: "incoming",
        type: "response",
        method: "tools/list",
        payload: {
          jsonrpc: "2.0",
          result: {
            tools: [{ name: "search_documents" }, { name: "create_ticket" }],
          },
          id: 2,
        },
        summary: "The server returns tool definitions that the agent can evaluate against the user's goal.",
      },
      {
        id: "3-request",
        timestamp: "2026-03-22T10:00:00.300Z",
        direction: "outgoing",
        type: "request",
        method: "resources/list",
        payload: {
          jsonrpc: "2.0",
          method: "resources/list",
          params: {},
          id: 3,
        },
        summary: "The client asks which read-only resources exist for context gathering.",
      },
      {
        id: "3-response",
        timestamp: "2026-03-22T10:00:00.360Z",
        direction: "incoming",
        type: "response",
        method: "resources/list",
        payload: {
          jsonrpc: "2.0",
          result: {
            resources: [{ uri: "docs://company/handbook" }],
          },
          id: 3,
        },
        summary: "The server returns resource URIs that the agent can read before it acts.",
      },
    ],
    warnings: [
      "This is demo data, so the JSON-RPC trace is illustrative rather than captured from a live server.",
    ],
  });
}
