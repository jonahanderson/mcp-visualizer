import { NextResponse } from "next/server";
import { z } from "zod";

import { inspectServer, toConnectionError } from "@/lib/mcp/inspect";
import type { InspectionApiResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const inspectSchema = z.object({
  url: z.string().trim().optional(),
  demo: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const body = inspectSchema.parse(await request.json());
    const snapshot = await inspectServer(body.url ?? "", body.demo === true);

    return NextResponse.json<InspectionApiResponse>({
      ok: true,
      snapshot,
    });
  } catch (error) {
    const connectionError = toConnectionError(error);

    return NextResponse.json<InspectionApiResponse>(
      {
        ok: false,
        error: connectionError,
      },
      {
        status: connectionError.statusCode && connectionError.statusCode >= 400
          ? connectionError.statusCode
          : 400,
      },
    );
  }
}
