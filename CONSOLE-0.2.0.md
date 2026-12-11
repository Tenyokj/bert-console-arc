# Console 0.2.0 Beta.0

Status: integration candidate, not an automatic production publication.

## Coverage

- Overview adds independently fetched V4 observed counters and a requests link.
- Requests uses individual metric cards, scoped provenance, request cards and decoded event cards. Empty activity stays empty; setup events are not completed orders.
- The Network Monitor includes V4. Missing configuration, indexing errors, wrong registry identity or lag over 128 blocks cannot produce an all-sources-online status.
- Data Explorer has 37 collections: 15 V2.4, 18 V3.2 and four V4 entities. Query Studio supports all three configured sources. Both remain read-only.
- V2.4 covers transparent Pool accounting and earned fee revenue, not only a beneficiary balance. Historical V2.3 grant rules remain unchanged.
- Deployments includes ProtocolRevenueTreasury, all 14 V4 infrastructure creations and the new Factory ProxyAdmin. Only the new snapshot Factory is monitored as a proxy; V4 order contracts are immutable. Old Factory and Community references are retained.

The V4 references come from the verified 11 December 2026 creation receipts.
They are not an explorer source-verification or public delivery-pilot claim.
The read-only client does not enable dApp writes or alter existing contracts.

## Data Boundaries

V4 summary and requests use the existing block-pinned, RPC-reconciled reader.
Catalog and custom Studio queries are indexed read models, not that reader's
RPC certificate. Counters describe observed events from configured start blocks.
Approval, executor withdrawal, fee collection, forwarding and beneficiary release
are different actions; no combined value is presented as money earned by a user.

V4 applications have no root field in this schema. The catalog first derives
request addresses from the configured root, then applies that allowlist. It
fails explicitly if the bounded scope reaches 1,000 requests. Studio provides a
request-scope query and an application query with an intentionally empty default
address list. Supply verified addresses; an empty list is not proof of no activity.
No arbitrary caller-supplied upstream URL is accepted.

## Publication

Review this branch in Preview before merging. Existing Production environment
variables override code defaults; the V2 endpoint must support the V2.4 revenue
schema (`bert-arc-testnet/v0.4.0`). Keep the four V4 values configured together:
`BERT_V4_SUBGRAPH_URL`, `BERT_V4_RPC_URL`, `BERT_V4_REGISTRY_ADDRESS`,
`BERT_V4_CHAIN_ID`. Their reviewed Arc values are in README. None is a private key.
Do not expose Graph deployment keys to the browser or commit environment files.

The frontend's `subgraph-v4` directory currently lives on the separately reviewed
`feat/v4-client-foundation` branch / PR #63 in `bert-front-arc`. Its absence from
that repository's default branch does not mean the indexer is absent or that this
Console should redeploy it. Do not merge the unfinished dApp just to publish a folder.

## Versioning And Beta

`package.json` is the Console version source; the lockfile root, visible footer
and page metadata must match. This update changes the Console from 0.1.0-beta.0
to 0.2.0-beta.0, independently of V2.4 / V3.2 / V4 contract versions. Only the
package/lockfile root version metadata changes; dependency versions are unchanged.

Beta is not removed by changing a label. A stable release needs acceptance with
populated orders in all supported modes, paging/export/error-state regression
coverage, review of remaining dependency exceptions, and observed operational
stability. Read-only empty-index acceptance is not a full public V4 pilot or a
mainnet/security certification.

## Checks

```sh
node --test scripts/*.test.mjs
npm run lint
npm run build
```

The integration suite covers three-source routing, registry scoping, missing
configuration, wrong identities, indexing errors, lag and version consistency.
Browser acceptance must also exercise desktop/mobile requests, Overview,
catalog queries, Query Studio and the deployment directory against live Arc data.
