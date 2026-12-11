import { NextRequest, NextResponse } from "next/server";
import { protocol } from "@/lib/protocol";
import { graphSource } from "@/lib/graph-source";
import type { SourceHealth } from "@/lib/types";

export const dynamic = "force-dynamic";

async function check(
  label: string,
  endpoint: string,
  body: object,
  isRpc = false,
  identity?: { chainId: number; registry: string },
): Promise<SourceHealth> {
  const startedAt = Date.now();
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`${label}: HTTP ${response.status}`);
    const result = await response.json();
    if (result.errors?.length || result.error)
      throw new Error(
        result.errors?.[0]?.message ?? result.error.message ?? "Source error",
      );
    const block = isRpc
      ? Number.parseInt(result.result, 16)
      : Number(result.data?._meta?.block?.number);
    if (!Number.isFinite(block)) throw new Error("Invalid block response");
    if (!isRpc && result.data?._meta?.hasIndexingErrors !== false)
      throw new Error("Indexer reports errors or unknown indexing status");
    if (identity) {
      const index = result.data?.index;
      if (
        String(index?.chainId) !== String(identity.chainId) ||
        String(index?.registry).toLowerCase() !==
          identity.registry.toLowerCase() ||
        index?.coverage !== "OBSERVED_EVENTS_ONLY"
      ) {
        throw new Error(
          "V4 index identity or coverage does not match configuration",
        );
      }
    }
    return {
      ok: true,
      latencyMs: Date.now() - startedAt,
      detail: "Connected",
      block,
    };
  } catch (error) {
    return {
      ok: false,
      latencyMs: Date.now() - startedAt,
      detail: error instanceof Error ? error.message : "Unavailable",
      block: null,
    };
  }
}

export async function GET(request: NextRequest) {
  const fresh = request.nextUrl.searchParams.has("fresh");
  const graphBody = {
    query: "{ _meta { block { number } hasIndexingErrors } }",
  };
  const [rpc, v2, v3, v4] = await Promise.all([
    check(
      "RPC",
      protocol.rpcUrl,
      { jsonrpc: "2.0", id: 1, method: "eth_blockNumber", params: [] },
      true,
    ),
    check("V2", protocol.subgraphs.v2, graphBody),
    check("V3.2", protocol.subgraphs.v3, graphBody),
    (async (): Promise<SourceHealth> => {
      try {
        const { endpoint, root } = graphSource("v4");
        const chainId = protocol.chainId;
        if (Number(process.env.BERT_V4_CHAIN_ID) !== chainId)
          throw new Error("V4 must use the Console Arc Testnet chain");
        const result = await check(
          "V4",
          endpoint,
          {
            query: `query V4Health { _meta { block { number } hasIndexingErrors } index: v4Index(id: "${chainId}:${root!.toLowerCase()}") { chainId registry coverage } }`,
          },
          false,
          { chainId, registry: root! },
        );
        return { ...result, configured: true };
      } catch (error) {
        return {
          ok: false,
          block: null,
          latencyMs: 0,
          configured: false,
          detail:
            error instanceof Error
              ? error.message
              : "V4 configuration unavailable",
        };
      }
    })(),
  ]);
  // Reachability alone is not freshness. Do not mark a stalled index green.
  for (const source of [v2, v3, v4]) {
    if (
      source.ok &&
      source.block !== null &&
      rpc.block !== null &&
      Math.abs(rpc.block - source.block) > 128
    ) {
      source.ok = false;
      source.detail =
        source.block > rpc.block
          ? "Indexer is ahead of the configured RPC; check source consistency"
          : `Indexer lag: ${rpc.block - source.block} blocks`;
    }
  }
  return NextResponse.json(
    { checkedAt: new Date().toISOString(), rpc, v2, v3, v4 },
    {
      headers: {
        "Cache-Control": fresh
          ? "no-store"
          : "public, s-maxage=60, must-revalidate",
      },
    },
  );
}
