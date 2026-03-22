export const SUPPORTED_PROTOCOL_VERSIONS = [
  "2025-11-25",
  "2025-06-18",
  "2025-03-26",
  "2024-11-05",
] as const;

export const MCP_CLIENT_INFO = {
  name: "MCP Explorer",
  title: "MCP Explorer",
  version: "0.1.0",
  description:
    "An educational MCP inspector that teaches protocol concepts while exploring a remote server.",
  websiteUrl: "https://example.local/mcp-explorer",
};

export const MCP_CLIENT_CAPABILITIES = {};

export const DEFAULT_TIMEOUT_MS = 12_000;
export const MAX_PAGINATION_PAGES = 6;
