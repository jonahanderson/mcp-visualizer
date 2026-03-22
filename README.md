# MCP Explorer

MCP Explorer is a production-ready educational web app for inspecting remote Model Context Protocol servers.

It combines three modes in one interface:

- an MCP inspector
- a protocol debugger
- a guided tutorial

Users can paste an MCP server URL, connect to it over MCP-style JSON-RPC transport expectations, inspect tools/resources/prompts, and learn what each concept means as they navigate.

## Features

- Landing page with a single MCP URL input and sample targets
- Remote inspection through a Next.js API route so the browser does not need direct CORS access
- Streamable HTTP MCP initialization and capability discovery
- Graceful handling for partial capability support
- Error explanations for invalid URL, unreachable server, auth required, non-MCP endpoints, unsupported transport, malformed responses, and timeouts
- Server overview page with capability cards and transport details
- Tools page with search, schema summaries, risk labeling, and example invocations
- Resources page with resource/template exploration and a tools-vs-resources explainer table
- Prompts page with arguments, example rendered prompt text, and payload examples
- Inspector page with JSON-RPC trace events and raw/friendly views
- Teach Me mode with a progressive walkthrough of the connected server
- Simulation mode that highlights likely relevant tools/resources/prompts for a natural-language request
- Mock development server target via `mock://weather-lab`
- Local browser history for recently inspected servers
- Dark mode

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn-style UI primitives
- next-themes

## Architecture

The app is intentionally split into layers:

- `app/`
  Next.js routes and API handlers
- `components/explorer/`
  Route-level UI for landing, overview, tools, resources, prompts, inspector, teach mode, and simulation
- `components/ui/`
  Reusable design primitives
- `lib/mcp/`
  Transport, introspection, mock data, normalization, and error handling
- `lib/education/`
  Educational callout content
- `lib/simulation.ts`
  Lightweight reasoning heuristic for simulation mode
- `hooks/`
  Client-side inspection state and local history
- `types/mcp.ts`
  Normalized internal MCP model

## Component Tree

High-level route tree:

- `/`
  `LandingPage`
- `/explorer`
  `ExplorerShell`
  `OverviewPage`
- `/explorer/tools`
  `ExplorerShell`
  `ToolsPage`
- `/explorer/resources`
  `ExplorerShell`
  `ResourcesPage`
- `/explorer/prompts`
  `ExplorerShell`
  `PromptsPage`
- `/explorer/inspector`
  `ExplorerShell`
  `InspectorPage`
- `/explorer/teach`
  `ExplorerShell`
  `TeachPage`
- `/explorer/simulate`
  `ExplorerShell`
  `SimulationPage`

Shared explorer building blocks live in `components/explorer/shared.tsx` and include:

- `PageHeader`
- `SectionExplainer`
- `ConnectionSummary`
- `CapabilityGraph`
- `JsonViewer`
- `TraceTimeline`
- inspection loading/error states

## MCP Inspection Flow

`app/api/inspect/route.ts` calls `inspectServer()` from `lib/mcp/introspect.ts`.

That flow:

1. validates the target URL
2. attempts `initialize` over Streamable HTTP JSON-RPC
3. sends `notifications/initialized`
4. lists `tools`, `resources`, `resources/templates`, and `prompts` when the server advertises those capabilities
5. records a trace log of requests and responses
6. normalizes the raw protocol objects into a stable internal model for the UI

The transport layer assumes MCP is JSON-RPC based and does not assume REST endpoints like `/tools`.

## Mock Data

Use the built-in mock target:

```text
mock://weather-lab
```

This returns a realistic normalized MCP inspection payload with tools, resources, templates, prompts, and trace events so the app can be explored without a live server.

## Development

Install dependencies:

```bash
npm install
```

Run the app:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

Type-check the codebase:

```bash
npm run typecheck
```

## Notes

- v1 focuses on unauthenticated or simple public endpoints
- the explorer currently provides example payloads and teaching previews rather than executing live tool calls
- live resource reads and richer auth flows are natural next steps
