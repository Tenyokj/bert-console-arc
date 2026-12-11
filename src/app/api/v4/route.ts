import { NextRequest, NextResponse } from "next/server";
import { createPublicClient, http } from "viem";
import { readV4Index, v4IndexConfig } from "@/lib/v4-indexer";

export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const page = request.nextUrl.searchParams.get("page") || "0";
  if (!/^\d{1,3}$/.test(page) || Number(page) > 199)
    return NextResponse.json({ error: "Invalid page." }, { status: 400 });
  try {
    const config = v4IndexConfig(process.env);
    if (!config)
      return NextResponse.json(
        {
          configured: false,
          error:
            "V4 index not connected. No public V4 activity total is claimed.",
        },
        { status: 503 },
      );
    const client = createPublicClient({
      transport: http(config.rpc, { timeout: 10_000, retryCount: 0 }),
    });
    return NextResponse.json(
      {
        configured: true,
        data: await readV4Index(config, client, Number(page)),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        configured: true,
        error:
          "V4 verification unavailable: index, RPC, canonical block or displayed request state did not agree. Missing data is not zero.",
      },
      { status: 502 },
    );
  }
}
