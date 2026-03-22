import { NextResponse } from "next/server";
import { z } from "zod";

import { fetchResourcePreview, toConnectionError } from "@/lib/mcp/inspect";
import type { ResourcePreviewApiResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const previewSchema = z.object({
  url: z.string().trim(),
  uri: z.string().trim(),
});

export async function POST(request: Request) {
  try {
    const body = previewSchema.parse(await request.json());
    const preview = await fetchResourcePreview(body.url, body.uri);

    return NextResponse.json<ResourcePreviewApiResponse>({
      ok: true,
      preview,
    });
  } catch (error) {
    const connectionError = toConnectionError(error);

    return NextResponse.json<ResourcePreviewApiResponse>(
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
