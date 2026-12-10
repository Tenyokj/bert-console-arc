import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
const require = createRequire(import.meta.url),
  api = {};
const source = fs.readFileSync(
  new URL("../src/lib/v4-indexer.ts", import.meta.url),
  "utf8",
);
new Function(
  "exports",
  "require",
  ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText,
)(api, require);
const address = (n) => `0x${n.toString(16).padStart(40, "0")}`,
  hash = `0x${"ab".repeat(32)}`;
const env = {
  BERT_V4_CHAIN_ID: "31337",
  BERT_V4_REGISTRY_ADDRESS: address(1),
  BERT_V4_RPC_URL: "http://127.0.0.1:18546",
  BERT_V4_SUBGRAPH_URL: "http://127.0.0.1:19600/subgraphs/name/local",
};
function fixture() {
  const config = api.v4IndexConfig(env),
    calls = [];
  const meta = { block: { number: 99, hash }, hasIndexingErrors: false };
  const row = {
    id: `31337:${address(2)}`,
    address: address(2),
    kind: "SponsoredRequest",
    directoryId: "1",
    organizer: address(3),
    humanOrganizer: null,
    communityPolicy: null,
    status: 2,
    applicationCount: "2",
    selectedApplication: "2",
    deliveryEscrow: address(4),
    refundCredit: "200",
    complete: true,
    updatedAtBlock: "99",
  };
  const payload = {
    _meta: meta,
    index: {
      chainId: "31337",
      registry: address(1),
      coverage: "OBSERVED_EVENTS_ONLY",
      ...Object.fromEntries(
        [
          "observedRequests",
          "observedCompleted",
          "observedApprovedGross",
          "observedExecutorWithdrawn",
          "observedFeesCollected",
          "observedFeesForwarded",
        ].map((key) => [key, "1"]),
      ),
    },
    requests: [row],
    events: [],
  };
  const fetcher = async (_url, request) => {
    calls.push(JSON.parse(request.body));
    return {
      ok: true,
      json: async () => ({
        data: calls.length % 2 ? { _meta: meta } : payload,
      }),
    };
  };
  const values = {
    registry: address(1),
    status: 2,
    applicationCount: 2n,
    selectedApplication: 2n,
    deliveryEscrow: address(4),
    refundCredit: 200n,
  };
  const client = {
    getChainId: async () => 31337,
    getBlockNumber: async () => 100n,
    getBlock: async () => ({ hash }),
    readContract: async (request) => {
      if (request.functionName === "usdc") return address(8);
      if (request.functionName === "decimals") return 6;
      assert.equal(request.blockNumber, 99n);
      return values[request.functionName];
    },
  };
  return { config, client, payload, meta, row, fetcher, calls, values };
}
test("no V4 env means unconfigured, never an assumed public endpoint", () =>
  assert.equal(api.v4IndexConfig({}), null));
test("partial config, mainnet, zero address and insecure remote endpoints fail closed", () => {
  for (const patch of [
    { BERT_V4_CHAIN_ID: "1" },
    { BERT_V4_REGISTRY_ADDRESS: address(0) },
    { BERT_V4_RPC_URL: "http://example.com" },
    { BERT_V4_CHAIN_ID: "5042002" },
    { BERT_V4_SUBGRAPH_URL: "https://user:password@example.com" },
  ])
    assert.throws(() => api.v4IndexConfig({ ...env, ...patch }));
  assert.throws(() => api.v4IndexConfig({ BERT_V4_CHAIN_ID: "31337" }));
});
test("one pinned Graph block and displayed RPC request reconciliation; counts are observed not pages", async () => {
  const f = fixture();
  const data = await api.readV4Index(f.config, f.client, 0, f.fetcher);
  assert.equal(data.status, "verified");
  assert.equal(data.observed.observedRequests, "1");
  assert.equal(data.requests.length, 1);
  assert.equal(data.hasMore, false);
  assert.deepEqual(f.calls[1].variables.at, { hash });
  assert.match(data.scope, /page sizes are not totals/);
});
test("lag is explicit, never a healthy-current-state label", async () => {
  const f = fixture();
  f.client.getBlockNumber = async () => 999n;
  assert.equal(
    (await api.readV4Index(f.config, f.client, 0, f.fetcher)).status,
    "lagging",
  );
});
for (const [name, mutate] of [
  [
    "wrong RPC chain",
    (f) => {
      f.client.getChainId = async () => 1;
    },
  ],
  [
    "canonical hash disagreement",
    (f) => {
      f.client.getBlock = async () => ({ hash: `0x${"cd".repeat(32)}` });
    },
  ],
  [
    "missing index errors metadata",
    (f) => {
      delete f.meta.hasIndexingErrors;
    },
  ],
  [
    "indexing error",
    (f) => {
      f.meta.hasIndexingErrors = true;
    },
  ],
  [
    "wrong registry identity",
    (f) => {
      f.payload.index.registry = address(9);
    },
  ],
  [
    "unknown coverage",
    (f) => {
      f.payload.index.coverage = "COMPLETE";
    },
  ],
  [
    "incomplete contract snapshot",
    (f) => {
      f.row.complete = false;
    },
  ],
  [
    "RPC request mismatch",
    (f) => {
      f.values.refundCredit = 201n;
    },
  ],
  [
    "unknown status",
    (f) => {
      f.row.status = 4;
    },
  ],
  [
    "malformed amount",
    (f) => {
      f.payload.index.observedFeesCollected = "-1";
    },
  ],
  [
    "duplicate requests",
    (f) => {
      f.payload.requests.push(f.row);
    },
  ],
  [
    "future contract snapshot",
    (f) => {
      f.row.updatedAtBlock = "100";
    },
  ],
  [
    "wrong settlement decimals",
    (f) => {
      f.client.readContract = async () => 18;
    },
  ],
])
  test(`rejects ${name} without inventing a zero snapshot`, async () => {
    const f = fixture();
    mutate(f);
    await assert.rejects(() =>
      api.readV4Index(f.config, f.client, 0, f.fetcher),
    );
  });
test("no event without exact chain/transaction/log provenance", async () => {
  const f = fixture();
  f.payload.events.push({
    id: "fake",
    transactionHash: hash,
    logIndex: "1",
    blockNumber: "99",
    parameterNames: [],
    parameterTypes: [],
    parameterValues: [],
  });
  await assert.rejects(
    () => api.readV4Index(f.config, f.client, 0, f.fetcher),
    /provenance/,
  );
});
test("GraphQL errors and absent index state are failures, not empty activity", async () => {
  const f = fixture();
  f.payload.index = null;
  await assert.rejects(() => api.readV4Index(f.config, f.client, 0, f.fetcher));
  await assert.rejects(() =>
    api.readV4Index(f.config, f.client, 0, async () => ({
      ok: true,
      json: async () => ({ errors: [{ message: "unknown entity" }] }),
    })),
  );
});
test("bad pagination is rejected before Graph access", async () => {
  for (const page of [-1, 200, 1.5, NaN]) {
    const f = fixture();
    await assert.rejects(() =>
      api.readV4Index(f.config, f.client, page, f.fetcher),
    );
    assert.equal(f.calls.length, 0);
  }
});
test("the route and UI contain no wallet writes or caller-supplied upstream URLs", () => {
  for (const path of [
    "../src/app/api/v4/route.ts",
    "../src/components/SponsoredRequests.tsx",
  ]) {
    const text = fs.readFileSync(new URL(path, import.meta.url), "utf8");
    assert.doesNotMatch(
      text,
      /sendTransaction|writeContract|wallet_|personal_sign/,
    );
  }
  const route = fs.readFileSync(
    new URL("../src/app/api/v4/route.ts", import.meta.url),
    "utf8",
  );
  assert.match(route, /status: 503/);
  assert.doesNotMatch(route, /searchParams.get\("url"\)/);
});
