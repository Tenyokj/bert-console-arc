"use client";

import { useEffect, useState } from "react";
import { RefreshCw, ArrowUpRight, Layers } from "lucide-react";
import type { V4Snapshot } from "@/lib/v4-indexer";
import { formatUnits } from "viem";

export function SponsoredRequests() {
  const [page, setPage] = useState(0),
    [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    data?: V4Snapshot;
    error?: string;
  }>();
  const key = `${page}:${refresh}`;
  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/v4?page=${page}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok || !payload.data)
          throw new Error(payload.error || "V4 unavailable.");
        if (!controller.signal.aborted) setResult({ key, data: payload.data });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResult({
            key,
            error: error instanceof Error ? error.message : "V4 unavailable.",
          });
      });
    return () => controller.abort();
  }, [key, page]);
  const current = result?.key === key ? result : undefined;
  const data = current?.data;
  const explorer =
    data?.chainId === 5042002 ? "https://testnet.arcscan.app" : null;
  return (
    <div style={{ display: "grid", gap: 24 }}>
      <section className="page-title">
        <div style={{ minWidth: 0 }}>
          <p className="page-overline">
            <Layers size={16} aria-hidden /> SPONSORED REQUESTS · V4
          </p>
          <h1>
            From a brief.
            <br />
            To reviewed delivery.
          </h1>
          <p>
            Read-only requests, applications and milestone history from the
            configured deployment, checked against its index and canonical RPC
            state. Nothing here signs transactions.
          </p>
          <button
            className="secondary-button"
            type="button"
            disabled={!current}
            onClick={() => setRefresh((value) => value + 1)}
          >
            <RefreshCw size={14} aria-hidden /> Refresh V4
          </button>
        </div>
      </section>
      <section
        className="surface-panel"
        style={{ padding: 24 }}
        aria-live="polite"
      >
        {!current && <p>Checking V4 index and canonical RPC state…</p>}
        {current?.error && <p role="alert">{current.error}</p>}
        {data && (
          <>
            <p>
              <strong>
                {data.status === "verified"
                  ? "Displayed requests agree with RPC"
                  : "Indexer is lagging"}
              </strong>{" "}
              · chain {data.chainId} · indexed block {data.block} · RPC head{" "}
              {data.rpcHead}
            </p>
            <p style={{ overflowWrap: "anywhere" }}>
              Root {data.registry} · {data.blockHash}
            </p>
            <p>{data.scope}</p>
          </>
        )}
      </section>
      {data && (
        <>
          <section className="surface-panel" style={{ padding: 24 }}>
            <h2>Observed activity, not protocol-wide totals</h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))",
                gap: 20,
              }}
            >
              {[
                ["Requests observed", "observedRequests", false],
                ["Escrows completed", "observedCompleted", false],
                ["Approved gross", "observedApprovedGross", true],
                ["Withdrawn by executors", "observedExecutorWithdrawn", true],
                ["Earned fees collected", "observedFeesCollected", true],
                ["Fees forwarded to Treasury", "observedFeesForwarded", true],
              ].map(([label, field, money]) => (
                <article key={String(field)}>
                  <p>{label}</p>
                  <strong>
                    {money
                      ? `${formatUnits(BigInt(data.observed[String(field)]), 6)} test USDC`
                      : data.observed[String(field)]}
                  </strong>
                </article>
              ))}
            </div>
          </section>
          <section className="surface-panel" style={{ padding: 24 }}>
            <h2>Registered requests</h2>
            {!data.requests.length && (
              <p>
                No requests observed on this page. This is not a claim that
                every deployment has zero requests.
              </p>
            )}
            <div style={{ display: "grid", gap: 16 }}>
              {data.requests.map((request) => (
                <article
                  key={request.id}
                  style={{
                    borderBottom: "1px solid var(--border)",
                    paddingBottom: 18,
                    overflowWrap: "anywhere",
                  }}
                >
                  <h3>
                    Request #{request.directoryId ?? "unknown"} ·{" "}
                    {
                      ["Awaiting funding", "Open", "Awarded", "Closed"][
                        request.status!
                      ]
                    }
                  </h3>
                  <p>{request.address}</p>
                  <p>
                    Organizer {request.humanOrganizer || request.organizer} ·
                    Applications {request.applicationCount} · Selected #
                    {request.selectedApplication}
                  </p>
                  <p>
                    {request.communityPolicy
                      ? `Community policy ${request.communityPolicy} · its directory ID may differ`
                      : "Organizer/Jury request"}
                  </p>
                  {explorer && (
                    <a
                      href={`${explorer}/address/${request.address}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Inspect contract <ArrowUpRight size={14} aria-hidden />
                    </a>
                  )}
                </article>
              ))}
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 16,
                marginTop: 20,
              }}
            >
              <button
                className="secondary-button"
                type="button"
                disabled={!page}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous requests
              </button>
              <span>Page {page + 1} · 25 per page, not a total</span>
              <button
                className="secondary-button"
                type="button"
                disabled={!data.hasMore || page >= 199}
                onClick={() => setPage((value) => value + 1)}
              >
                Next requests
              </button>
            </div>
          </section>
          <section className="surface-panel" style={{ padding: 24 }}>
            <h2>Latest 25 observed events</h2>
            <p>
              Approval, credit withdrawal, refund collection and Treasury
              forwarding are separate events. Hashes are commitments, not
              reconstructed brief/proof text.
            </p>
            {data.events.map((event) => (
              <details
                key={event.id}
                style={{ padding: "12px 0", overflowWrap: "anywhere" }}
              >
                <summary>
                  {event.name} · block {event.blockNumber} · log{" "}
                  {event.logIndex}
                </summary>
                <p>
                  {event.contractKind} · {event.contract}
                </p>
                <p>{event.transactionHash}</p>
                <dl>
                  {event.parameterNames.map((name, index) => (
                    <div key={`${name}:${index}`}>
                      <dt>
                        {name} ({event.parameterTypes[index]})
                      </dt>
                      <dd>{event.parameterValues[index]}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
