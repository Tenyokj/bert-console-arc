import { NextRequest, NextResponse } from "next/server";
import {
  buildDatasetQuery,
  buildV4RequestScopeQuery,
  datasetById,
} from "@/lib/datasets";
import { graphSource } from "@/lib/graph-source";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const MAX_PAGE = 199;

export async function GET(request: NextRequest) {
  const dataset = datasetById.get(
    request.nextUrl.searchParams.get("dataset") ?? "",
  );
  const pageValue = request.nextUrl.searchParams.get("page") ?? "0";
  const page = Number(pageValue);
  if (
    !dataset ||
    !/^\d+$/.test(pageValue) ||
    !Number.isInteger(page) ||
    page > MAX_PAGE
  ) {
    return NextResponse.json(
      { error: "Unknown dataset or page." },
      { status: 400 },
    );
  }

  const fresh = request.nextUrl.searchParams.has("fresh");

  try {
    const source = graphSource(dataset.source);
    let requestAddresses: string[] | undefined;
    if (dataset.source === "v4" && dataset.entity === "v4Applications") {
      // This schema has no root on applications; derive the allowlist from this root only.
      const scopeResponse = await fetch(source.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: buildV4RequestScopeQuery(source.root) }),
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
      const scope = await scopeResponse.json();
      const requests = scope.data?.requests;
      if (
        !scopeResponse.ok ||
        scope.errors?.length ||
        !Array.isArray(requests) ||
        scope.data?._meta?.hasIndexingErrors !== false
      ) {
        throw new Error(
          "Unable to establish the V4 application request scope.",
        );
      }
      if (requests.length >= 1000)
        throw new Error(
          "Application scope exceeds the 999-request browser limit. Use a request-specific query in Query Studio.",
        );
      requestAddresses = requests.map(
        (item: { address: string }) => item.address,
      );
    }
    const query = buildDatasetQuery(
      dataset,
      page,
      PAGE_SIZE,
      source.root,
      requestAddresses,
    );
    const upstream = await fetch(source.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const result = await upstream.json();
    if (
      !upstream.ok ||
      result.errors?.length ||
      !Array.isArray(result.data?.records)
    ) {
      throw new Error(
        result.errors?.[0]?.message ??
          `Indexer returned HTTP ${upstream.status}`,
      );
    }
    return NextResponse.json(
      {
        dataset: dataset.id,
        page,
        pageSize: PAGE_SIZE,
        records: result.data.records.slice(0, PAGE_SIZE),
        hasMore: result.data.records.length > PAGE_SIZE,
        block: result.data._meta?.block?.number ?? null,
        hasIndexingErrors: result.data._meta?.hasIndexingErrors ?? false,
        query,
      },
      {
        headers: {
          "Cache-Control": fresh
            ? "no-store"
            : "public, s-maxage=60, stale-while-revalidate=60",
        },
      },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Indexer unavailable" },
      { status: 502 },
    );
  }
}
