import type { InspectionErrorInfo } from "@/types/mcp";

export function buildInspectionError(
  code: InspectionErrorInfo["code"],
  detail?: string,
): InspectionErrorInfo {
  const entry = {
    invalid_url: {
      title: "Invalid server URL",
      explanation:
        "This input is not a valid HTTP or HTTPS URL, so MCP Explorer cannot even start the handshake.",
      likelyCause: "The URL is missing a scheme, contains a typo, or points to a non-web transport.",
      nextStep:
        "Use a full MCP endpoint URL such as https://example.com/mcp or try the built-in mock server.",
    },
    unreachable: {
      title: "Server unreachable",
      explanation:
        "The request never completed successfully, so the explorer could not negotiate an MCP session.",
      likelyCause:
        "The host may be down, blocked by networking rules, or the endpoint path may be wrong.",
      nextStep:
        "Check that the server is online, that the URL path is correct, and that the endpoint is reachable from this environment.",
    },
    non_mcp: {
      title: "This does not look like an MCP endpoint",
      explanation:
        "The server responded, but not in a way that matches MCP's JSON-RPC handshake expectations.",
      likelyCause:
        "The URL points to a REST API, website, or another service rather than an MCP endpoint.",
      nextStep:
        "Try the dedicated MCP endpoint path, not a general website or API root.",
    },
    unsupported_transport: {
      title: "Unsupported transport",
      explanation:
        "This endpoint appears to use a transport pattern that MCP Explorer v1 does not fully support.",
      likelyCause:
        "Older servers may still use the deprecated HTTP+SSE endpoint model instead of Streamable HTTP.",
      nextStep:
        "Use a Streamable HTTP MCP endpoint if available, or upgrade the server transport.",
    },
    malformed_response: {
      title: "Malformed JSON-RPC response",
      explanation:
        "The endpoint replied, but the body could not be interpreted as valid MCP JSON-RPC data.",
      likelyCause:
        "The server returned incomplete JSON, HTML, text logs, or a non-standard response format.",
      nextStep:
        "Inspect the raw response in your server logs or test the endpoint with another MCP client.",
    },
    missing_capabilities: {
      title: "Server metadata was incomplete",
      explanation:
        "Initialization succeeded, but the server did not provide a usable capability map.",
      likelyCause:
        "The server implementation may be partial, outdated, or returning unexpected handshake data.",
      nextStep:
        "Check the initialize result from the server and confirm it returns capabilities and serverInfo.",
    },
    auth_required: {
      title: "Authorization required",
      explanation:
        "The endpoint appears protected, so the explorer cannot inspect it anonymously right now.",
      likelyCause:
        "The server expects OAuth or another auth flow before it will answer initialize or list requests.",
      nextStep:
        "Try an open endpoint for now. Auth support can be added in a later version of MCP Explorer.",
    },
    timeout: {
      title: "Request timed out",
      explanation:
        "The MCP handshake or introspection request took too long, so the explorer stopped waiting.",
      likelyCause:
        "The server may be slow, hanging during initialization, or streaming without ever completing.",
      nextStep:
        "Retry the request, confirm the server is healthy, or increase the timeout in a future revision.",
    },
    unknown: {
      title: "Unknown inspection failure",
      explanation:
        "The explorer hit an unexpected problem while trying to inspect the server.",
      likelyCause:
        "The response shape or failure path did not match the common MCP cases we handle explicitly.",
      nextStep:
        "Check the trace log and raw response details to narrow down what the endpoint actually returned.",
    },
  }[code];

  return {
    code,
    ...entry,
    detail,
  };
}
