import type { Address, PublicClient } from "viem";
import { parseAbi } from "viem";

export type V4IndexConfig = {
  endpoint: string;
  rpc: string;
  registry: Address;
  chainId: number;
};
export function v4IndexConfig(
  env: Record<string, string | undefined>,
): V4IndexConfig | null {
  const keys = [
    "BERT_V4_SUBGRAPH_URL",
    "BERT_V4_RPC_URL",
    "BERT_V4_REGISTRY_ADDRESS",
    "BERT_V4_CHAIN_ID",
  ];
  if (keys.every((key) => !env[key]?.trim())) return null;
  const registry = env.BERT_V4_REGISTRY_ADDRESS;
  if (
    !registry ||
    !/^0x[\da-fA-F]{40}$/.test(registry) ||
    /^0x0{40}$/i.test(registry)
  )
    throw new Error("V4 requires an explicit nonzero registry address.");
  const chainId = Number(env.BERT_V4_CHAIN_ID);
  if (![31337, 5042002].includes(chainId))
    throw new Error("V4 requires an explicit local or Arc Testnet chain.");
  for (const key of ["BERT_V4_SUBGRAPH_URL", "BERT_V4_RPC_URL"]) {
    const url = new URL(env[key] || "");
    if (
      url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        chainId === 31337 &&
        ["127.0.0.1", "localhost"].includes(url.hostname)
      )
    )
      throw new Error(
        "Use HTTPS, or explicit local loopback services on chain 31337.",
      );
    if (url.username || url.password)
      throw new Error("V4 endpoint user-info is not supported.");
  }
  return {
    endpoint: env.BERT_V4_SUBGRAPH_URL!,
    rpc: env.BERT_V4_RPC_URL!,
    chainId,
    registry: registry as Address,
  };
}
const requestAbi = parseAbi([
  "function registry() view returns (address)",
  "function status() view returns (uint8)",
  "function applicationCount() view returns (uint256)",
  "function selectedApplication() view returns (uint256)",
  "function deliveryEscrow() view returns (address)",
  "function refundCredit() view returns (uint256)",
]);
export type V4Record = {
  id: string;
  address: Address;
  kind: string;
  directoryId: string | null;
  organizer: Address | null;
  humanOrganizer: Address | null;
  communityPolicy: Address | null;
  status: number | null;
  applicationCount: string | null;
  selectedApplication: string | null;
  deliveryEscrow: Address | null;
  refundCredit: string | null;
  complete: boolean;
  updatedAtBlock: string;
};
export type V4JournalEvent = {
  id: string;
  name: string;
  contract: string;
  contractKind: string;
  transactionHash: string;
  logIndex: string;
  blockNumber: string;
  timestamp: string;
  parameterNames: string[];
  parameterTypes: string[];
  parameterValues: string[];
};
export type V4Snapshot = {
  chainId: number;
  registry: Address;
  block: number;
  blockHash: string;
  rpcHead: string;
  status: "verified" | "lagging";
  scope: string;
  page: number;
  hasMore: boolean;
  observed: Record<string, string>;
  requests: V4Record[];
  events: V4JournalEvent[];
};
const uint = (value: unknown) => {
  if (
    typeof value !== "string" ||
    !/^\d{1,78}$/.test(value) ||
    BigInt(value) >= 2n ** 256n
  )
    throw new Error("Malformed V4 indexed integer.");
  return value;
};

/** Graph discovery/history is checked against the canonical RPC block and each displayed request. */
export async function readV4Index(
  config: V4IndexConfig,
  client: PublicClient,
  page = 0,
  fetcher: typeof fetch = fetch,
): Promise<V4Snapshot> {
  if (!Number.isInteger(page) || page < 0 || page > 199)
    throw new Error("Invalid V4 page.");
  if ((await client.getChainId()) !== config.chainId)
    throw new Error("V4 RPC chain differs from the configured index.");
  const graph = async (
    query: string,
    variables: Record<string, unknown> = {},
  ) => {
    const response = await fetcher(config.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const result = await response.json();
    if (!response.ok || result.errors?.length || !result.data)
      throw new Error("V4 index unavailable or returned GraphQL errors.");
    return result.data;
  };
  const latest = (
    await graph("{ _meta { block { number hash } hasIndexingErrors } }")
  )._meta;
  const block = latest?.block?.number,
    blockHash = latest?.block?.hash;
  if (
    latest?.hasIndexingErrors !== false ||
    !Number.isSafeInteger(block) ||
    block < 0 ||
    !/^0x[\da-fA-F]{64}$/.test(blockHash || "")
  )
    throw new Error("V4 index metadata is incomplete or has indexing errors.");
  const token = await client.readContract({
    address: config.registry,
    abi: parseAbi(["function usdc() view returns (address)"]),
    functionName: "usdc",
    blockNumber: BigInt(block),
  });
  if (
    (await client.readContract({
      address: token,
      abi: parseAbi(["function decimals() view returns (uint8)"]),
      functionName: "decimals",
      blockNumber: BigInt(block),
    })) !== 6
  )
    throw new Error("V4 requires the configured six-decimal settlement token.");
  const data = await graph(
    `query V4Snapshot($at: Block_height!, $root: Bytes!, $id: ID!, $skip: Int!) {
    _meta(block: $at) { block { number hash } hasIndexingErrors }
    index: v4Index(id: $id, block: $at) { chainId registry coverage observedRequests observedCompleted observedApprovedGross observedExecutorWithdrawn observedFeesCollected observedFeesForwarded }
    requests: v4ContractStates(first:26, skip:$skip, orderBy:id, orderDirection:asc, block:$at, where:{root:$root,kind:"SponsoredRequest"}) {
      id address kind directoryId organizer humanOrganizer communityPolicy status applicationCount selectedApplication deliveryEscrow refundCredit complete updatedAtBlock
    }
    events: v4Events(first:25, orderBy:blockNumber, orderDirection:desc, block:$at, where:{root:$root}) {
      id name contract contractKind transactionHash logIndex blockNumber timestamp parameterNames parameterTypes parameterValues
    }
  }`,
    {
      at: { hash: blockHash },
      root: config.registry.toLowerCase(),
      id: `${config.chainId}:${config.registry.toLowerCase()}`,
      skip: page * 25,
    },
  );
  if (
    data._meta?.hasIndexingErrors !== false ||
    data._meta?.block?.hash?.toLowerCase() !== blockHash.toLowerCase() ||
    data._meta?.block?.number !== block
  )
    throw new Error("V4 snapshot changed during pagination.");
  const index = data.index;
  if (
    !index ||
    index.chainId !== String(config.chainId) ||
    index.registry?.toLowerCase() !== config.registry.toLowerCase() ||
    index.coverage !== "OBSERVED_EVENTS_ONLY"
  )
    throw new Error(
      "V4 index identity or coverage differs from configuration; no total is asserted.",
    );
  if (
    !Array.isArray(data.requests) ||
    data.requests.length > 26 ||
    !Array.isArray(data.events) ||
    data.events.length > 25
  )
    throw new Error("Malformed V4 records.");
  const requests = data.requests.slice(0, 25) as V4Record[];
  const seen = new Set<string>();
  for (const row of requests) {
    if (
      !/^0x[\da-fA-F]{40}$/.test(row.address) ||
      row.kind !== "SponsoredRequest" ||
      row.complete !== true ||
      row.id !== `${config.chainId}:${row.address.toLowerCase()}` ||
      seen.has(row.id)
    )
      throw new Error(
        "V4 request read is partial, duplicated or has an invalid identity.",
      );
    seen.add(row.id);
    if (BigInt(uint(row.updatedAtBlock)) > BigInt(block))
      throw new Error("V4 request timestamp exceeds the pinned block.");
    if (!Number.isInteger(row.status) || row.status! < 0 || row.status! > 3)
      throw new Error("Unknown V4 request status.");
    const values = await Promise.all(
      (
        [
          "registry",
          "status",
          "applicationCount",
          "selectedApplication",
          "deliveryEscrow",
          "refundCredit",
        ] as const
      ).map((functionName) =>
        client.readContract({
          address: row.address,
          abi: requestAbi,
          functionName,
          blockNumber: BigInt(block),
        }),
      ),
    );
    if (
      String(values[0]).toLowerCase() !== config.registry.toLowerCase() ||
      Number(values[1]) !== row.status ||
      String(values[2]) !== uint(row.applicationCount) ||
      String(values[3]) !== uint(row.selectedApplication) ||
      String(values[4]).toLowerCase() !== row.deliveryEscrow?.toLowerCase() ||
      String(values[5]) !== uint(row.refundCredit)
    )
      throw new Error("V4 indexed request differs from canonical RPC state.");
  }
  const observed: Record<string, string> = {};
  for (const key of [
    "observedRequests",
    "observedCompleted",
    "observedApprovedGross",
    "observedExecutorWithdrawn",
    "observedFeesCollected",
    "observedFeesForwarded",
  ])
    observed[key] = uint(index[key]);
  const eventIds = new Set<string>();
  for (const event of data.events as V4JournalEvent[]) {
    if (
      !/^0x[\da-fA-F]{64}$/.test(event.transactionHash) ||
      !/^0x[\da-fA-F]{40}$/.test(event.contract) ||
      eventIds.has(event.id)
    )
      throw new Error("Malformed V4 journal provenance.");
    eventIds.add(event.id);
    if (
      !Array.isArray(event.parameterNames) ||
      !Array.isArray(event.parameterTypes) ||
      !Array.isArray(event.parameterValues) ||
      event.parameterNames.length !== event.parameterValues.length ||
      event.parameterTypes.length !== event.parameterValues.length ||
      event.id !==
        `${config.chainId}:${event.transactionHash}:${uint(event.logIndex)}` ||
      BigInt(uint(event.blockNumber)) > BigInt(block)
    )
      throw new Error("Malformed V4 journal provenance.");
  }
  const head = await client.getBlockNumber();
  const canonical = await client.getBlock({ blockNumber: BigInt(block) });
  if (
    canonical.hash?.toLowerCase() !== blockHash.toLowerCase() ||
    head < BigInt(block) ||
    (await client.getChainId()) !== config.chainId
  )
    throw new Error("V4 indexed block is not canonical on this RPC.");
  return {
    chainId: config.chainId,
    registry: config.registry,
    block,
    blockHash,
    rpcHead: head.toString(),
    status: head - BigInt(block) > 128n ? "lagging" : "verified",
    scope:
      "Observed events from configured start blocks only; page sizes are not totals. RPC reconciliation covers the displayed request page. Completed means approved stages, not all credits withdrawn. Treasury beneficiary payouts are not attributed to V4 here.",
    page,
    hasMore: data.requests.length > 25,
    observed,
    requests,
    events: data.events,
  };
}
