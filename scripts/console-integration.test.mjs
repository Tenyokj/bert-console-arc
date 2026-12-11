import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";
import { parse } from "graphql";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const cache = new Map();
function load(relative) {
  const file = path.resolve(root, relative);
  if (cache.has(file)) return cache.get(file);
  const api = {};
  cache.set(file, api);
  const localRequire = (name) => {
    if (name.startsWith("@/")) return load(`src/${name.slice(2)}.ts`);
    if (name.startsWith(".") && !name.endsWith(".json"))
      return load(
        path.relative(root, path.resolve(path.dirname(file), `${name}.ts`)),
      );
    return require(
      name.startsWith(".") ? path.resolve(path.dirname(file), name) : name,
    );
  };
  new Function(
    "exports",
    "require",
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText,
  )(api, localRequire);
  return api;
}
const catalog = load("src/lib/datasets.ts");
const presets = load("src/lib/queryPresets.ts");
const config = load("src/lib/protocol.ts");
const { NextRequest } = require("next/server");
const registry = "0xb8fe319064978bf88c008aeaeee28d00d7271102";
const v4Env = {
  BERT_V4_CHAIN_ID: "5042002",
  BERT_V4_REGISTRY_ADDRESS: registry,
  BERT_V4_SUBGRAPH_URL: "https://example.test/graph-v4",
  BERT_V4_RPC_URL: "https://example.test/rpc",
};
async function fixture(action, fetcher, env = v4Env) {
  const originalFetch = globalThis.fetch;
  const saved = Object.fromEntries(
    Object.keys(v4Env).map((key) => [key, process.env[key]]),
  );
  for (const key of Object.keys(v4Env)) {
    if (env[key] === undefined) delete process.env[key];
    else process.env[key] = env[key];
  }
  globalThis.fetch = fetcher;
  try {
    return await action();
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}
const response = (data) => Response.json({ data });
const meta = { block: { number: 100 }, hasIndexingErrors: false };

test("all three layers have unique catalog entries and parseable starter queries", () => {
  assert.equal(
    new Set(catalog.datasets.map((item) => item.id)).size,
    catalog.datasets.length,
  );
  for (const source of ["v2", "v3", "v4"]) {
    assert.ok(catalog.datasets.some((item) => item.source === source));
    assert.ok(presets.queryPresets.some((item) => item.source === source));
  }
  for (const item of catalog.datasets) parse(catalog.buildDatasetQuery(item));
  for (const item of presets.queryPresets) parse(item.query);
  assert.ok(
    catalog.datasets.some((item) => item.entity === "protocolRevenueReceivers"),
  );
  assert.ok(
    catalog.datasets.some((item) => item.entity === "revenueBeneficiaries"),
  );
});

test("Console version comes from package metadata, independently of protocol labels", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json")));
  const lock = JSON.parse(
    fs.readFileSync(path.join(root, "package-lock.json")),
  );
  assert.equal(load("src/lib/version.ts").consoleVersion, pkg.version);
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[""].version, pkg.version);
  assert.equal(config.sourceLabels.v2, "V2.4 Funding");
});

test("reviewed references include Treasury and V4, without duplicate contract addresses", () => {
  assert.ok(
    config.protocol.contracts.some(
      (item) =>
        item.address.toLowerCase() ===
        "0xecf9d2fd1914d1afa124498931fdaa976d4e143b",
    ),
  );
  assert.ok(
    config.protocol.contracts.some(
      (item) => item.address.toLowerCase() === registry,
    ),
  );
  assert.equal(
    new Set(config.protocol.contracts.map((item) => item.address.toLowerCase()))
      .size,
    config.protocol.contracts.length,
  );
  assert.equal(
    config.monitoredProxies.filter((item) => item.group.startsWith("V4"))
      .length,
    1,
  );
});

test("V4 source is optional and cannot be replaced with a caller-provided URL", async () => {
  const route = load("src/app/api/graphql/route.ts");
  let calls = 0;
  await fixture(
    async () => {
      const request = (source, query = "{ _meta { block { number } } }") =>
        new NextRequest("https://console.test/api/graphql", {
          method: "POST",
          body: JSON.stringify({ source, query, url: "https://evil.test" }),
        });
      assert.equal(
        (await route.POST(request("https://evil.test"))).status,
        400,
      );
      assert.equal(
        (await route.POST(request("v4", "mutation { test }"))).status,
        400,
      );
      assert.equal((await route.POST(request("v4"))).status, 502);
    },
    async () => {
      calls++;
      throw new Error("must not fetch");
    },
    {},
  );
  assert.equal(calls, 0);
});

test("Query Studio can read V4 only through its configured endpoint", async () => {
  const route = load("src/app/api/graphql/route.ts");
  await fixture(
    async () => {
      const result = await route.POST(
        new NextRequest("https://console.test/api/graphql", {
          method: "POST",
          body: JSON.stringify({
            source: "v4",
            query: "{ _meta { block { number } } }",
          }),
        }),
      );
      assert.equal(result.status, 200);
    },
    async (url) => {
      assert.equal(url, v4Env.BERT_V4_SUBGRAPH_URL);
      return response({ _meta: meta });
    },
  );
});

test("V4 health checks configured registry identity and indexing errors, not just HTTP success", async () => {
  const route = load("src/app/api/health/route.ts");
  for (const scenario of [
    "healthy",
    "wrong-root",
    "index-error",
    "lagging",
    "ahead-of-rpc",
  ]) {
    await fixture(
      async () => {
        const body = await (
          await route.GET(
            new NextRequest("https://console.test/api/health?fresh=1"),
          )
        ).json();
        assert.equal(body.v4.ok, scenario === "healthy");
        assert.equal(body.v4.configured, true);
      },
      async (_url, request) => {
        assert.equal(request.cache, "no-store");
        const payload = JSON.parse(request.body);
        if (payload.method) return Response.json({ result: "0xc8" });
        return response({
          _meta: {
            ...meta,
            block: {
              number:
                scenario === "lagging"
                  ? 0
                  : scenario === "ahead-of-rpc"
                    ? 1000
                    : 200,
            },
            hasIndexingErrors: scenario === "index-error",
          },
          index: {
            chainId: "5042002",
            registry:
              scenario === "wrong-root"
                ? "0x0000000000000000000000000000000000000001"
                : registry,
            coverage: "OBSERVED_EVENTS_ONLY",
          },
        });
      },
    );
  }
});

test("missing V4 configuration cannot produce all-sources-online health", async () => {
  const route = load("src/app/api/health/route.ts");
  await fixture(
    async () => {
      const body = await (
        await route.GET(new NextRequest("https://console.test/api/health"))
      ).json();
      assert.equal(body.v4.ok, false);
      assert.equal(body.v4.configured, false);
      assert.equal(body.v4.block, null);
    },
    async (_url, req) =>
      JSON.parse(req.body).method
        ? Response.json({ result: "0x64" })
        : response({ _meta: meta }),
    {},
  );
});

test("record queries bind V4 state/events to operator root, not a querystring root", async () => {
  const route = load("src/app/api/records/route.ts");
  for (const item of catalog.datasets.filter(
    (item) => item.source === "v4" && item.entity !== "v4Applications",
  )) {
    await fixture(
      async () => {
        const result = await route.GET(
          new NextRequest(
            `https://console.test/api/records?dataset=${item.id}&root=evil`,
          ),
        );
        assert.equal(result.status, 200);
      },
      async (url, request) => {
        assert.equal(url, v4Env.BERT_V4_SUBGRAPH_URL);
        const { query } = JSON.parse(request.body);
        assert.ok(query.includes(registry));
        assert.ok(!query.includes("evil"));
        return response({ records: [], _meta: meta });
      },
    );
  }
});

test("application catalog uses root-scoped requests, never every application", async () => {
  const route = load("src/app/api/records/route.ts");
  const item = catalog.datasets.find(
    (item) => item.entity === "v4Applications",
  );
  const executorRequest = "0x0000000000000000000000000000000000000002";
  let calls = 0;
  await fixture(
    async () => {
      const result = await route.GET(
        new NextRequest(`https://console.test/api/records?dataset=${item.id}`),
      );
      assert.equal(result.status, 200);
    },
    async (_url, request) => {
      const { query } = JSON.parse(request.body);
      if (++calls === 1) {
        assert.match(query, /root:/);
        assert.ok(query.includes(registry));
        return response({
          requests: [{ address: executorRequest }],
          _meta: meta,
        });
      }
      assert.match(query, /request_in:/);
      assert.ok(query.includes(executorRequest));
      return response({ records: [], _meta: meta });
    },
  );
  assert.equal(calls, 2);
});
