![LOGO](/public/bert-console-banner.png)

# BERT Console

**V0.2.0 Beta.0 · published on Arc Testnet · read-only**

- Console: [bertdao-console.vercel.app](https://bertdao-console.vercel.app)
- Source: [bert-console-arc](https://github.com/Tenyokj/bert-console-arc)
- Protocol dApp: [bertdao.vercel.app](https://bertdao.vercel.app)
- Developer docs: [BERT Console guide](https://bertdao-docs.vercel.app/#bert-console)

Public, read-only observability interface for BERT on Arc Testnet. It supports V2.4 Funding, V3.2 Communities and V4 Sponsored Requests through Graph Studio and Arc RPC. It does not connect a wallet or submit transactions. See [Console 0.2.0 integration](./CONSOLE-0.2.0.md) for publication and Beta exit criteria.

## Features

- Overview with protocol treasury, rounds, communities, recent proposals, funding-target and seven-day activity charts, a lifecycle map and indexer progress. The funding bars compare requested minimums from the latest 20 ideas; they do not show money raised. The activity bars count records from the loaded recent sample by UTC day, not all onchain events.
- V2.4 explorer for ideas, rounds, milestone requests, grant payouts and transparent treasury accounting. V2.3 grant rules are retained; the release label does not rewrite historical rounds.
- V3.2 explorer for communities, proposals, slate rounds, execution plans, reviews, members and withdrawals. Community details include Hub, Treasury and creator addresses.
- Data Explorer for 37 indexed collections across all three layers, including five V2.4 revenue collections and four V4 collections. Each collection has on-demand pages of 25, current-page search, record inspection, address/transaction links, CSV export and a prefilled Query Studio link. V4 state/events are scoped to the configured registry. Application scoping is bounded to fewer than 1,000 requests; above that limit, use a request-specific query rather than a silently truncated list.
- Deployment directory with canonical proxy/contract addresses and current implementation addresses read from EIP-1967 slots, explorer links and pause status for operational V2 proxies.
- Query Studio with starter queries, GraphQL formatting, JSON variables, `Ctrl/Command + Enter`, multi-collection table/JSON responses (20 rows per table page), copyable query and cURL, result export and local query history.
- Live source health with Arc head block and indexed blocks. Data refreshes every three minutes while the tab is visible; the refresh button requests fresh data immediately.

The overview deliberately labels limited lists as recent samples. The `Members` tab counts at most 40 latest membership records across **all** communities, not the protocol-wide number of unique members or the total for one community. The Funding, Communities and Deployments tables show six loaded records per page. Data Explorer requests indexed lists in server-side pages of 25; its search and CSV export apply to the current page. Use Query Studio for custom filters and full historical analysis.

In V3.2, `Binary yes/no` applies only to binary proposals. Slate votes are allocated to candidates: the Slate rounds tab shows total stake across candidates, the winning candidate's stake and the execution budget after settlement. Before settlement, budget is pending. The current subgraph exposes individual slate votes in Data Explorer; it does not provide an aggregate weight for every non-winning candidate in the proposal summary. The Communities tab loads only the latest 16 slate rounds, so use Data Explorer for older rounds.

## Data boundaries

The console is an indexed read model, not a block explorer, wallet, transaction relayer, security audit or real-time alerting service. A subgraph can lag the chain, and dashboard cards are labelled as recent samples when they are not all-time totals. Verify balances, permissions, settlement and transaction outcomes against contract state and receipts. All displayed assets are Arc Testnet assets without monetary value.

The current Graph Studio **development** URLs are limited to 3,000 queries per day. The shared dashboard uses short caches, but custom Query Studio requests are uncached and count individually. This beta is for testnet exploration, not high-volume public API traffic. There is no paid Graph plan or secret API key in this repository.

## Architecture

| Route | Purpose |
| --- | --- |
| `/api/summary` | Recent V2.4/V3.2 dashboard data with a shared cache; V4 overview uses `/api/v4` separately. |
| `/api/health` | Arc RPC and all three indexer heads, errors and lag; V4 registry identity is checked. |
| `/api/records` | Paginated Graph collections for Data Explorer. |
| `/api/contracts` | Read-only proxy implementation and pause checks. |
| `/api/graphql` | Bounded, read-only GraphQL queries from Query Studio. |
| `/api/v4` | Optional V4 block-pinned request page and observed event history, reconciled with RPC. |

UI routes are `/`, `/funding`, `/communities`, `/explore`, `/deployments`, `/console` and `/requests`. Source URLs and contract addresses are in `src/lib/protocol.ts`; page metadata, sitemap and robots point to `https://bertdao-console.vercel.app`.

## V4 Published Index

Current publication and acceptance are tracked in the
[Core Arc release record](https://github.com/Tenyokj/bert-core-arc/blob/arc-usdc-migration/docs/V4-ARC-TESTNET-RELEASE.md)
and [acceptance scope](https://github.com/Tenyokj/bert-core-arc/blob/arc-usdc-migration/docs/V4-ARC-ACCEPTANCE.md).
The 10 December final-candidate report remains dated historical evidence, not the
current publication status or a clean npm audit.

The 10 December transport/build patch uses Viem 2.58.11, cross-spawn 7.1.1 and
ws 8.23.1. Console audit now reports 0 Critical / 0 High / 7 Moderate package
findings. 28 reader/dependency tests and production build/lint pass locally; this
is not a zero-vulnerability claim. See the
[patch evidence](https://github.com/Tenyokj/bert-core-arc/blob/arc-usdc-migration/docs/V4-DEPENDENCY-PATCH-2026-12-10.md).

V4 infrastructure was deployed on Arc Testnet on 11 December 2026: all 14
creation receipts, runtime bytecode and wiring were checked by the Core rollout
verifier. The separate Graph deployment is
`QmVikXzBPzhpNrXLXNS2eb23EPBaftMv7UGWVF34uVVumi`.
Console 0.2.0-beta.0 is published at the public URL above, checked again on
12 December 2026 with V4 source health and the completed Organizer order visible.
The public Organizer settlement is separate from local native-fork Jury/Community
acceptance. Data Explorer, Query Studio and shared health include all three layers.
No wallet, relayer or transaction submission is added.

Configure all four server-side variables together: `BERT_V4_SUBGRAPH_URL`,
`BERT_V4_RPC_URL`, `BERT_V4_REGISTRY_ADDRESS`, `BERT_V4_CHAIN_ID`.
There are deliberately no guessed public V4 defaults. Empty configuration returns
503 with an explicit unavailable state, not zero activity. Arc requires HTTPS and
chain 5042002; loopback HTTP is permitted only for local chain 31337.

### Verified Arc Testnet Configuration

Set these four variables on the Console Vercel project, then redeploy the
intended preview. Keep existing V2/V3 configuration unchanged:

```dotenv
BERT_V4_SUBGRAPH_URL=https://api.studio.thegraph.com/query/1742046/bert-v-4-arc-testnet/v4.0.0
BERT_V4_RPC_URL=https://arc-testnet.drpc.org
BERT_V4_REGISTRY_ADDRESS=0xB8Fe319064978bf88C008AeAEEE28d00D7271102
BERT_V4_CHAIN_ID=5042002
```

On 11 December the actual `readV4Index` reader returned `verified` at indexed
block **76749614**, hash
`0xa1efea3c13ef4dae00a107b2288fa145ac2ab2712acff0a058dc9635d28499ec`,
with RPC head 76749619, no indexing errors, zero observed requests/completions
and two observed infrastructure events. The endpoint deployment CID matched the
Studio deployment above. This is a dated empty-index/read-path check, not a
completed-order pilot, source verification on ArcScan or mainnet approval.
Recheck `/api/v4` and `/requests` on the configured preview before publication.

The separate `subgraph-v4` in the published frontend repository discovers contracts from the
configured root registry, Community directory and fee router. Start blocks define
coverage: counters mean **observed events**, not proven all-time protocol totals.
The Console validates index identity, indexing errors, canonical block hash and
the displayed request page's status/application/award/refund fields against RPC.
Requests are paged by 25, latest events by 25; page sizes are not totals. An RPC
lag over 128 blocks is labelled. Unavailable/inconsistent reads fail closed.

Approval, executor credit withdrawal, organizer refunds and router fee forwarding
are distinct actions. Completed escrow is not proof every credit was withdrawn.
Treasury beneficiary payouts are not attributed to V4 here. Committed hashes do
not reconstruct private brief/proof text or establish work quality.

```bash
node --test scripts/v4-indexer.test.mjs scripts/treasury-revenue.test.mjs
BERT_CONSOLE_URL=http://127.0.0.1:3035 node scripts/v4-smoke.mjs
```

The second command expects an unconfigured local Console and checks unavailable
UX on desktop/mobile, not public Graph activity. Actual local Graph/reorg/replay
acceptance is run from the frontend candidate with `V4_GRAPH_ACCEPTANCE=1 node
scripts/e2e/v4-community-local.mjs`. It uses compiled contracts, mock USDC and an
owned local chain; it does not deploy to Arc or certify mainnet safety.

5 December contract-only Graph acceptance passed:62 actual V4 logs, one-block
rollback, distinct-CID clean replay and this Console reader's canonical RPC
reconciliation.27 Console/Treasury tests, types/scoped lint/build and unconfigured
desktop/mobile smoke pass. This does not close Organizer/Jury all-branch QA,
browser reload repeatability, a public V4 deployment or a native Arc pilot.

Later5December **production-browser + Graph + actual Console reader** run also
passed:42 Community UI receipts,63 actual indexed logs, one-block rollback and
distinct-CID clean replay. Local injected TEST wallet/MockUSDC only. Separate
Organizer/Jury production-browser scenarios exercise creation, selection,
correction, fixed-payee settlement and missing-result recovery. These local
checks do not establish public Arc deployment or native-USDC acceptance.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The environment file is optional because safe public defaults are included.
You can also open the LAN URL printed by Next.js (for example, `http://192.168.0.105:3000`). The dev server automatically permits this machine's current local IPv4 addresses so its client scripts and live data work from other devices on the same network.

```bash
npm run lint
npm run build
npm run format:check
npm run smoke # run after starting the dev server in another terminal
```

The browser smoke test uses local Google Chrome on macOS by default. On other systems, set `BERT_CHROME_PATH` to a Chromium executable and optionally `BERT_CONSOLE_URL` to the running site URL. It covers desktop/mobile navigation, tables, Query Studio, exports and the Retina WebGL hero; it does not replace review of every indexed contract flow.

## Vercel

Import [bert-console-arc](https://github.com/Tenyokj/bert-console-arc) as a separate Next.js Vercel project with repository root as the Root Directory. Deploy the `arc-console-migration` branch after making it the repository's default and Vercel's Production Branch. The intended production address is `https://bertdao-console.vercel.app`; Vercel must confirm the assigned domain before announcing it as live. The three values in `.env.example` can be overridden in Production and Preview settings. They are public endpoint URLs, not keys.

After deployment, check `/`, `/communities`, `/explore`, `/console`, `/api/health`, `/robots.txt` and `/sitemap.xml` on the production domain. Confirm both indexers are online and a known Arc Testnet round has the expected amounts. Do not put deployment keys or wallet secrets in Vercel variables for this read-only project.

The dashboard uses short shared caches and a three-minute refresh cycle to respect Graph Studio's development endpoint limits. The on-demand explorer is cached for 60 seconds; live proxy state is cached for 120 seconds. For high public traffic, move the two indexers to production endpoints or add a dedicated cache before promoting this interface as a high-frequency monitoring service.

## Sources

- Arc Testnet RPC: `https://arc-testnet.drpc.org`
- V2.4: `https://api.studio.thegraph.com/query/1742046/bert-arc-testnet/v0.4.0`
- V3.2: `https://api.studio.thegraph.com/query/1742046/bert-v-3-1-arc-testnet/v3.2.1`
- Contract address references: [BERT Core deployment record](https://github.com/Tenyokj/bert-core-arc/blob/arc-usdc-migration/deployments/arc-testnet-v3.json)

This is testnet information and may lag behind the chain while the subgraphs index new blocks.

## V2.4 Treasury Accounting

FundingPool 2.0.0 and immutable ProtocolRevenueTreasury 1.0.0 are deployed on
Arc Testnet. V2 Graph v0.4.0 and both client endpoints were verified November 24.
The 2000-bps eligible-fee policy is active since November 27, 2026, 10:03:38 UTC (block 74359134).
RPC and V2 Graph/client proxies confirm the activation event and cleared schedule. Treasury address:
`0xeCF9D2fD1914D1aFa124498931fdAA976D4e143b`. This is testnet, not APY or equity.

The `/funding` page includes a separate pinned RPC accounting panel, served by
`GET /api/treasury` (optional positive uint256 `round` query). It distinguishes
actual/recorded custody, reserve, earned revenue, other funds and surplus/shortfall.
Legacy pools show revenue as unavailable, not zero. The indexed totals remain a
separate source and may lag the RPC snapshot.

The deployed V2.4 pool exposes current/scheduled policies, an older round's
original Treasury and up to 16 fixed beneficiaries with pending/released payouts.
Console stays read-only: no wallet, signing, collection or policy actions.
The shared reader validates pool/token bindings, share totals and accounting
invariants; identity getters alone are not an independent contract audit.

`BERT_FUNDING_POOL_ADDRESS` optionally overrides the current Arc pool address;
`BERT_ARC_RPC_URL` must point to chain 5042002. No public address changed here.
Viem 2.57.11 is pinned for ABI decoding, matching the dApp version. Run
`node --test scripts/treasury-revenue.test.mjs`, `npx tsc --noEmit`,
`npm run lint` and `npm run build`. Six reader tests, TypeScript and lint pass.
On November 24, Next.js and eslint-config-next were patched from 16.4.3 to
16.4.6; the production build now passes without bypassing the security guard.
Production-only npm audit reports zero findings; the full audit retains seven
moderate findings in the development minimatch/TypeScript-ESLint chain. These
are dated dependency checks, not an independent audit or a guarantee of safety.
Desktop/mobile treasury smoke also passes, using a local-contract fixture for
the modern readout, without wallet writes. Already published deployments require
the reviewed patch to be deployed before they receive it.
No public deployment or indexer change was performed.

## Contributing and security

See [CONTRIBUTING.md](./CONTRIBUTING.md) for contribution workflow and [SECURITY.md](./SECURITY.md) for private vulnerability reporting. BERT Console is licensed under [GPL-3.0](./LICENSE), like the other BERT repositories.

## Current and historical Communities

The current V3 graph endpoint is **v3.2.1**, retaining original V3.1 Factory
history alongside V3.2.0 and the V3.2.1 hotfix Factory. Labels identify the current Community Layer, not an
upgrade of every indexed Community. Deployments lists all three modular generations, including live proxy implementation/admin reads.
New V3.2 payments require fresh Admin quorum; original V3.1 Managers retain
their earlier automatic-payment policy. Console release versions are independent of protocol contract versions.
If Vercel already defines `BERT_V3_SUBGRAPH_URL`, update it to the v3.2.1
endpoint and redeploy; explicit environment values override code defaults.

V3.2.1 includes Manager 2.0.1's fixed correction deadline and permissionless expiry
of abandoned correction cooldowns. Existing immutable V3.2.0 Managers remain
affected. See the [receipt-backed hotfix record](https://github.com/Tenyokj/bert-core-arc/blob/arc-usdc-migration/docs/V3.2.1-ARC-TESTNET-RELEASE.md).
