import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const lock = JSON.parse(readFileSync(new URL("../package-lock.json", import.meta.url)));
test("Console installs reviewed same-major Viem, WebSocket and build patches", () => {
  for (const [name, entry] of Object.entries(lock.packages)) {
    if (name.endsWith("node_modules/cross-spawn")) assert.equal(entry.version, "7.1.1", name);
    if (name.endsWith("node_modules/ws")) assert.equal(entry.version, "8.23.1", name);
    if (name.endsWith("node_modules/viem")) assert.equal(entry.version, "2.58.11", name);
  }
  assert.equal(require("cross-spawn/package.json").version, "7.1.1");
  assert.equal(lock.packages["node_modules/next"].version, "16.4.6");
});
