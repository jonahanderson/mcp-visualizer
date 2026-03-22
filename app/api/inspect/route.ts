import { NextResponse } from "next/server";

import { inspectServer } from "@/lib/mcp/introspect";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { targetUrl?: string };
    const targetUrl = body.targetUrl?.trim();

    if (!targetUrl) {
      return NextResponse.json(
        {
          ok: false,
          errors: [
            {
              title: "Missing target URL",
              explanation: "No MCP server URL was provided to the inspect endpoint.",
            },
          ],
        },
        { status: 400 },
      );
    }

    const inspection = await inspectServer(targetUrl);
    return NextResponse.json(inspection, {
      status: inspection.ok ? 200 : 422,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        errors: [
          {
            title: "Inspection request failed",
            explanation:
              error instanceof Error ? error.message : "Unexpected request failure",
          },
        ],
      },
      { status: 500 },
    );
  }
}
