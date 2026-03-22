# MCP Explorer

MCP Explorer is a Next.js educational inspector for remote MCP servers.

It is meant to feel like:

- an MCP inspector
- a protocol debugger
- a guided tutorial

The app lets a user enter a remote MCP server URL, attempts a connection using common remote MCP transports, normalizes the discovered objects, and explains in plain English what an agent would do with them.

## What It Covers

- Landing page with MCP URL input, demo mode, and recent local history
- Server overview with capabilities, standard MCP flow, and product outcomes
- Tools page with schemas, risk cues, and example JSON-RPC calls
- Resources page with URI-based context and preview support when available
- Prompts page with arguments, rendered previews, and example requests
- Inspector page with request/response trace and plain-English explanations
- Teach Me mode with a step-by-step MCP walkthrough
- Simulation mode that ranks relevant tools/resources/prompts for a user request

## Architecture

The code is intentionally split into the layers from the prompt:

- `app/`
  Next.js app router pages and the `/api/inspect` route
- `components/`
  UI shell, page implementations, and shared primitives
- `lib/mcp/`
  MCP connection and introspection logic
- `lib/normalize/`
  Normalizes discovered MCP objects into a consistent internal snapshot
- `lib/education/`
  Teaching copy and simulation logic
- `lib/mock/`
  Mock MCP snapshot used for demo mode
- `lib/store/`
  Client-side context for the active inspection session and local history

## Component Tree

High-level structure:

- `app/layout.tsx`
  - `AppProviders`
  - `AppShell`
    - route page content
- Landing
  - connection form
  - product outcome cards
  - standard MCP explainer
  - recent history
- Server
  - connection summary cards
  - capability grid
  - comparison table
  - standard flow panels
- Tools / Resources / Prompts
  - list panel
  - selected detail panel
  - explanation callouts
  - JSON example viewers
- Inspector
  - trace timeline
  - explained/raw detail panel
- Teach Me
  - progress rail
  - tutorial content
  - dynamic example
- Simulation
  - request input
  - ranked candidates
  - rationale panels

## MCP Introspection Logic

The live inspector route is implemented in `lib/mcp/inspect.ts`.

Flow:

1. Validate the remote URL.
2. Try Streamable HTTP first.
3. Fall back to legacy HTTP + SSE if needed.
4. Connect with the official MCP TypeScript SDK.
5. Record an `initialize` trace entry.
6. If supported, list tools, resources, and prompts.
7. Read one previewable resource when possible for richer context.
8. Normalize everything into an `ExplorerSnapshot`.

The UI never assumes `/tools` or REST-style endpoints exist. It is built around MCP discovery and JSON-RPC flows.

## Normalized Model

The app normalizes server data into:

- `server`
- `capabilities`
- `tools`
- `resources`
- `prompts`
- `trace`
- `teachMe`
- `simulationExamples`

This keeps the page components simple and lets the educational copy stay consistent across live and mock sessions.

## Mock Data

Demo mode is powered by `lib/mock/snapshot.ts`.

Use it when:

- you want to explore the UI without a live server
- you want to understand the MCP concepts first
- you need a stable walkthrough for demos or development

## Running Locally

Install dependencies:

```bash
npm install
```

Start the app:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

## Notes

- The app supports dark mode.
- Inspection history is stored locally in the browser.
- v1 focuses on no-auth remote servers or demo mode.
- Auth/OAuth support is a reasonable next step, but the current UI already explains auth-required failures clearly.
