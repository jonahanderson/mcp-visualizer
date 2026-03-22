import type { ComparisonRow, ExplorerSnapshot, TeachStep } from "@/lib/types";

export const PRODUCT_OUTCOMES = [
  "Give an agent a standard way to discover external capabilities instead of hardcoding one integration at a time.",
  "Make agent actions safer because tools describe expected inputs and servers can expose read-only context separately from write actions.",
  "Improve reliability by letting the model inspect names, descriptions, and schemas before it decides what to call.",
  "Make debugging easier because the product can show the actual JSON-RPC flow instead of hiding the protocol behind a vague chat response.",
];

export const WHAT_IS_STANDARD = [
  "A client connects, sends initialize, and learns the server's protocol version plus capabilities.",
  "If the server exposes tools, resources, or prompts, the client lists them and uses those definitions to plan next steps.",
  "An agent usually reads descriptions and schemas first, may read resources for context, then calls a tool only when it has enough information.",
  "The exact tool ranking logic is product-specific, but the discovery-first flow is standard MCP behavior.",
];

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    concept: "Tool",
    bestFor: "Taking actions or asking a live system to do work.",
    whatAgentDoes: "Chooses a tool when the user request maps to the tool's name, description, and schema.",
    changesState: "Sometimes. Some tools read, others write, send, create, or mutate.",
    typicalShape: "Name, description, input schema, optional annotations like readOnlyHint.",
  },
  {
    concept: "Resource",
    bestFor: "Supplying context such as docs, records, config, or reference data.",
    whatAgentDoes: "Reads or references a URI when it needs grounding before answering or taking action.",
    changesState: "Usually no. Resources are the read-only side of the protocol.",
    typicalShape: "URI, name, optional mime type, and sometimes content previews.",
  },
  {
    concept: "Prompt",
    bestFor: "Reusable prompt templates that encode a known-good workflow.",
    whatAgentDoes: "Uses a server-defined template when it wants consistent phrasing or structure for a common task.",
    changesState: "No. Prompts shape the model's instructions rather than calling an external action directly.",
    typicalShape: "Name, description, prompt arguments, and a rendered message sequence.",
  },
];

export function buildTeachMeSteps(snapshot: ExplorerSnapshot): TeachStep[] {
  const primaryTool = snapshot.tools[0];
  const primaryResource = snapshot.resources[0];

  return [
    {
      id: "what-is-mcp",
      title: "What MCP Is",
      concept: "protocol",
      body:
        "MCP is a protocol for exposing capabilities to an agent. The important mindset is that the model does not start with magic knowledge of your systems. It connects through a client, inspects what the server exposes, and only then decides how to use those definitions.",
      takeaway: "MCP turns integrations into discoverable protocol objects instead of hidden app-specific glue.",
    },
    {
      id: "connection",
      title: "How Connection Works",
      concept: "connection",
      body: `In this app, the inspector first tries the standard Streamable HTTP transport and falls back to legacy HTTP+SSE when needed. After the transport is open, the client sends initialize and learns that this server is ${snapshot.server.name} using protocol ${snapshot.server.protocolVersion}.`,
      takeaway: "Connection is not the same as inspection. The first successful step is learning capabilities.",
    },
    {
      id: "discovery",
      title: "What An Agent Sees First",
      concept: "discovery",
      body: `The agent sees capability flags first, not business meaning. Here that means ${snapshot.tools.length} tools, ${snapshot.resources.length} resources, and ${snapshot.prompts.length} prompts are available to inspect. Discovery is standard. The explanation layer on top is product UX.`,
      takeaway: "Good agent products separate protocol facts from human-friendly teaching.",
    },
    {
      id: "tools-vs-resources",
      title: "Tools Versus Resources",
      concept: "concepts",
      body: primaryTool && primaryResource
        ? `${primaryTool.title} is a tool because it asks the server to do work. ${primaryResource.title} is a resource because it helps the model gather context before acting. A common product flow is: read resources to ground the model, then call the smallest tool that fits the request.`
        : "Tools are for doing or querying something live. Resources are for grounding the model with context. Mature products usually encourage reading context before taking action.",
      takeaway: "If you confuse tools and resources, the agent either acts too early or stays too passive.",
    },
    {
      id: "schemas",
      title: "Why Schemas Matter",
      concept: "schemas",
      body:
        "Schemas are how the model knows what arguments exist, which ones are required, and what format each field should take. In practice, schemas are one of the biggest determinants of whether tool use feels reliable or chaotic.",
      takeaway: "A model can only call tools confidently when the schema is clear enough to fill in the fields.",
    },
    {
      id: "lifecycle",
      title: "Typical Tool Call Lifecycle",
      concept: "lifecycle",
      body:
        "A usual product flow looks like this: user request arrives, the model reviews server definitions, gathers context from resources if needed, picks a tool with the best description/schema fit, fills the arguments, sends a JSON-RPC request, then interprets the response for the final user-facing answer.",
      takeaway: "The agent is doing discovery, selection, execution, and interpretation in that order.",
    },
    {
      id: "failure-modes",
      title: "Common Failure Modes",
      concept: "errors",
      body:
        "The main failure cases are transport mismatch, auth requirements, bad URLs, timeouts, and weak tool definitions. The best product response is to explain what failed in plain English, show the protocol detail for debugging, and suggest the next step instead of only dumping raw JSON.",
      takeaway: "A strong MCP product teaches through failure states, not just success states.",
    },
  ];
}
