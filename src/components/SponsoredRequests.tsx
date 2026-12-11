"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Blocks,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  FileCheck2,
  FileText,
  Fingerprint,
  Inbox,
  Info,
  Landmark,
  Layers,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { formatUnits } from "viem";
import type { V4Snapshot } from "@/lib/v4-indexer";
import { Eyebrow, SectionHeader, StateBadge } from "@/components/ui";
import "./sponsored-requests.css";

const metrics = [
  {
    field: "observedRequests",
    label: "Requests observed",
    category: "REQUESTS",
    note: "Registered in the observed event history",
    icon: FileText,
    tone: "blue",
    money: false,
  },
  {
    field: "observedCompleted",
    label: "Escrows completed",
    category: "DELIVERY",
    note: "Approved stages; not all credits withdrawn",
    icon: FileCheck2,
    tone: "mint",
    money: false,
  },
  {
    field: "observedApprovedGross",
    label: "Approved gross",
    category: "APPROVALS",
    note: "Approval does not mean executor withdrawal",
    icon: BadgeCheck,
    tone: "cyan",
    money: true,
  },
  {
    field: "observedExecutorWithdrawn",
    label: "Withdrawn by executors",
    category: "WITHDRAWALS",
    note: "Executor credits actually withdrawn",
    icon: ArrowDownToLine,
    tone: "coral",
    money: true,
  },
  {
    field: "observedFeesCollected",
    label: "Earned fees collected",
    category: "COLLECTION",
    note: "Collected fees; not Treasury forwarding",
    icon: CircleDollarSign,
    tone: "gold",
    money: true,
  },
  {
    field: "observedFeesForwarded",
    label: "Fees forwarded to Treasury",
    category: "TREASURY",
    note: "Not Treasury beneficiary payouts",
    icon: Landmark,
    tone: "lilac",
    money: true,
  },
] as const;

const requestStates = [
  { label: "Awaiting funding", tone: "warning" },
  { label: "Open", tone: "success" },
  { label: "Awarded", tone: "info" },
  { label: "Closed", tone: "neutral" },
] as const;

function exactValue(value: string | null | undefined, money = false) {
  if (value == null) return "Unavailable";
  const formatted = money ? formatUnits(BigInt(value), 6) : value;
  const [whole, fraction] = formatted.split(".");
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${fraction ? `.${fraction}` : ""}`;
}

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

  // Never render a previous page or refresh as the current verified snapshot.
  const current = result?.key === key ? result : undefined;
  const data = current?.data;
  const explorer =
    data?.chainId === 5042002 ? "https://testnet.arcscan.app" : null;
  const noObservedRequests =
    page === 0 && data?.observed.observedRequests === "0";

  return (
    <div className="v4r-page page-enter">
      <section className="v4r-hero" aria-labelledby="v4r-title">
        <div className="v4r-hero-copy">
          <Eyebrow>
            <Layers size={13} aria-hidden /> SPONSORED REQUESTS / V4
          </Eyebrow>
          <h1 id="v4r-title">
            From a brief.
            <br />
            <span>To reviewed delivery.</span>
          </h1>
          <p>
            Follow sponsored work, applications and milestone history from the
            configured deployment. Indexed activity, checked against canonical
            RPC state.
          </p>
          <div className="v4r-hero-actions">
            <button
              className="secondary-button"
              type="button"
              disabled={!current}
              onClick={() => setRefresh((value) => value + 1)}
            >
              <RefreshCw
                size={14}
                className={!current ? "spinning" : undefined}
                aria-hidden
              />
              {!current ? "Checking V4..." : "Refresh V4"}
            </button>
            <span className="v4r-readonly">
              <LockKeyhole size={13} aria-hidden /> Read-only. No transactions.
            </span>
          </div>
        </div>
        <aside className="v4r-lifecycle" aria-label="Request lifecycle guide">
          <span className="v4r-kicker">THE REQUEST LIFECYCLE</span>
          <div>
            <span className="v4r-step-icon">
              <FileText size={17} aria-hidden />
            </span>
            <span>
              <strong>Brief &amp; fund</strong>
              <small>Define the sponsored request</small>
            </span>
          </div>
          <div>
            <span className="v4r-step-icon">
              <Layers size={17} aria-hidden />
            </span>
            <span>
              <strong>Apply &amp; award</strong>
              <small>Select an executor</small>
            </span>
          </div>
          <div>
            <span className="v4r-step-icon">
              <ShieldCheck size={17} aria-hidden />
            </span>
            <span>
              <strong>Deliver &amp; review</strong>
              <small>Track milestone decisions</small>
            </span>
          </div>
          <p>Process guide, not live request status.</p>
        </aside>
      </section>

      <div aria-live="polite" aria-atomic="true" className="v4r-source-state">
        {!current && (
          <div className="v4r-checking" role="status">
            <LoaderCircle size={18} className="spinning" aria-hidden />
            <div>
              <strong>Checking index &amp; canonical RPC state</strong>
              <p>
                Reading page {page + 1}. No previous snapshot is shown as
                current.
              </p>
            </div>
          </div>
        )}
        {current?.error && (
          <div className="v4r-error" role="alert">
            <AlertCircle size={21} aria-hidden />
            <div>
              <strong>V4 data is unavailable</strong>
              <p>{current.error}</p>
              <p>
                This is not a zero-activity result. No counts or financial
                values are shown without a successful API response. Try Refresh
                V4.
              </p>
              {page > 0 && (
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => setPage(0)}
                >
                  <ChevronLeft size={14} aria-hidden /> Back to first page
                </button>
              )}
            </div>
          </div>
        )}
        {data && (
          <details
            className={`v4r-verification ${data.status === "lagging" ? "is-lagging" : ""}`}
          >
            <summary>
              <span className="v4r-verification-main">
                {data.status === "verified" ? (
                  <ShieldCheck size={18} aria-hidden />
                ) : (
                  <AlertCircle size={18} aria-hidden />
                )}
                <strong>
                  {data.status === "verified"
                    ? "Displayed requests agree with RPC"
                    : "Indexer is lagging"}
                </strong>
              </span>
              <span className="v4r-verification-meta">
                Chain {data.chainId} <span aria-hidden>/</span> Block{" "}
                {exactValue(String(data.block))}
              </span>
              <span className="v4r-disclosure-label">
                Technical details <ChevronDown size={14} aria-hidden />
              </span>
            </summary>
            <div className="v4r-verification-body">
              <p>
                Displayed requests are reconciled at the canonical indexed
                block, not asserted to reflect the latest RPC head.
                {data.status === "lagging" &&
                  " The index is more than 128 blocks behind the RPC head; treat this as historical state, not current activity."}
              </p>
              <dl className="v4r-provenance">
                <div>
                  <dt>Network / chain ID</dt>
                  <dd>
                    {data.chainId === 5042002
                      ? "Arc Testnet"
                      : data.chainId === 31337
                        ? "Local development"
                        : "Configured network"}{" "}
                    / {data.chainId}
                  </dd>
                </div>
                <div>
                  <dt>Indexed block</dt>
                  <dd>{exactValue(String(data.block))}</dd>
                </div>
                <div>
                  <dt>RPC head</dt>
                  <dd>{exactValue(data.rpcHead)}</dd>
                </div>
                <div>
                  <dt>Registry root</dt>
                  <dd>
                    <code>{data.registry}</code>
                  </dd>
                </div>
                <div className="v4r-full">
                  <dt>Canonical block hash</dt>
                  <dd>
                    <code>{data.blockHash}</code>
                  </dd>
                </div>
              </dl>
              <p className="v4r-scope-detail">{data.scope}</p>
            </div>
          </details>
        )}
      </div>

      {data && (
        <>
          <section
            aria-labelledby="v4r-metrics-title"
            className="v4r-metrics-section"
          >
            <div className="v4r-section-heading">
              <div>
                <span className="v4r-kicker">CONFIGURED DEPLOYMENT</span>
                <h2 id="v4r-metrics-title">Observed activity</h2>
              </div>
              <span className="v4r-scope-chip">
                <Fingerprint size={13} aria-hidden /> Not protocol-wide totals
              </span>
            </div>
            <div className="v4r-metrics">
              {metrics.map(
                ({ field, label, category, note, icon: Icon, tone, money }) => (
                  <article
                    className={`v4r-metric v4r-tone-${tone}`}
                    key={field}
                  >
                    <div className="v4r-metric-top">
                      <span>{category}</span>
                      <span className="v4r-metric-icon">
                        <Icon size={18} aria-hidden />
                      </span>
                    </div>
                    <h3>{label}</h3>
                    <div className="v4r-metric-value">
                      <strong>{exactValue(data.observed[field], money)}</strong>
                      {money && <span>test USDC</span>}
                    </div>
                    <p>{note}</p>
                  </article>
                ),
              )}
            </div>
            <p className="v4r-financial-note">
              <Info size={15} aria-hidden />
              <span>
                Observed events from configured start blocks only. Approvals,
                withdrawals, fee collection and Treasury forwarding are separate
                steps. Treasury beneficiary payouts are not attributed to V4
                here.
              </span>
            </p>
          </section>

          <section
            className="surface-panel v4r-requests"
            aria-label="Registered requests"
          >
            <SectionHeader
              eyebrow="REQUEST DIRECTORY"
              title="Registered requests"
              description="Contract state for this page, reconciled at the indexed block."
              action={
                <span className="v4r-count-chip">
                  {data.requests.length} on this page
                </span>
              }
            />
            {!data.requests.length && (
              <div className="v4r-empty">
                <span className="v4r-empty-icon">
                  <Inbox size={29} strokeWidth={1.5} aria-hidden />
                </span>
                <span className="v4r-kicker">
                  {noObservedRequests
                    ? "WAITING FOR THE FIRST REQUEST"
                    : "NOTHING ON THIS PAGE"}
                </span>
                <h3>
                  {noObservedRequests
                    ? "No sponsored requests observed yet."
                    : "No requests observed on this page."}
                </h3>
                <p>
                  {noObservedRequests
                    ? "The configured deployment has no requests in its observed history yet. Once requests are registered and indexed, their funding status, applications and delivery contracts will appear here."
                    : "This page returned no registered requests. Go back to an earlier page or refresh to check the index again."}
                </p>
                <div className="v4r-empty-guide">
                  <FileText size={14} aria-hidden />
                  <span>Registered request</span>
                  <ArrowRight size={13} aria-hidden />
                  <span>Applications &amp; delivery</span>
                </div>
                <small>
                  No sample orders. No inferred balances. Other deployments may
                  have activity.
                </small>
              </div>
            )}
            <div className="v4r-request-list">
              {data.requests.map((request) => {
                const state =
                  request.status == null
                    ? undefined
                    : requestStates[request.status];
                return (
                  <article className="v4r-request-card" key={request.id}>
                    <header>
                      <span className="v4r-request-icon">
                        <FileText size={20} aria-hidden />
                      </span>
                      <div>
                        <span className="v4r-kicker">SPONSORED REQUEST</span>
                        <h3>Request #{request.directoryId ?? "unknown"}</h3>
                      </div>
                      <StateBadge
                        label={state?.label ?? "Unknown status"}
                        tone={state?.tone ?? "neutral"}
                      />
                    </header>
                    <code className="v4r-contract-address">
                      {request.address}
                    </code>
                    <dl className="v4r-request-facts">
                      <div>
                        <dt>Applications</dt>
                        <dd>{exactValue(request.applicationCount)}</dd>
                      </div>
                      <div>
                        <dt>Selected application ID</dt>
                        <dd>
                          {request.selectedApplication == null
                            ? "Unavailable"
                            : `#${request.selectedApplication}`}
                        </dd>
                      </div>
                      <div>
                        <dt>Refund credit</dt>
                        <dd>
                          {exactValue(request.refundCredit, true)}{" "}
                          <small>test USDC</small>
                        </dd>
                      </div>
                    </dl>
                    <div className="v4r-organizer">
                      <span>Organizer</span>
                      <code>
                        {request.humanOrganizer ||
                          request.organizer ||
                          "Not indexed"}
                      </code>
                    </div>
                    <footer>
                      <span>
                        {request.communityPolicy
                          ? "Community-policy request"
                          : "Organizer / Jury request"}
                      </span>
                      {explorer && (
                        <a
                          className="subtle-link"
                          href={`${explorer}/address/${request.address}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Inspect contract{" "}
                          <ArrowUpRight size={14} aria-hidden />
                        </a>
                      )}
                    </footer>
                    <details className="v4r-request-details">
                      <summary>
                        Contract details <ChevronDown size={14} aria-hidden />
                      </summary>
                      <dl className="v4r-provenance">
                        <div className="v4r-full">
                          <dt>Delivery escrow</dt>
                          <dd>
                            <code>
                              {request.deliveryEscrow ?? "Not indexed"}
                            </code>
                          </dd>
                        </div>
                        <div className="v4r-full">
                          <dt>Organizer contract</dt>
                          <dd>
                            <code>{request.organizer ?? "Not indexed"}</code>
                          </dd>
                        </div>
                        {request.communityPolicy && (
                          <div className="v4r-full">
                            <dt>
                              Community policy (its directory ID may differ)
                            </dt>
                            <dd>
                              <code>{request.communityPolicy}</code>
                            </dd>
                          </div>
                        )}
                        <div>
                          <dt>State updated at block</dt>
                          <dd>{exactValue(request.updatedAtBlock)}</dd>
                        </div>
                      </dl>
                      <p>
                        Application IDs and refund credit are contract-reported
                        state. Refund credit is not a collected refund or an
                        executor payment.
                      </p>
                    </details>
                  </article>
                );
              })}
            </div>
            <nav className="v4r-pagination" aria-label="Request pages">
              <span>
                <strong>Page {page + 1}</strong>
                <small>25 per page, not a total</small>
              </span>
              <div>
                <button
                  className="secondary-button"
                  type="button"
                  disabled={!page}
                  onClick={() => setPage((value) => Math.max(0, value - 1))}
                >
                  <ChevronLeft size={15} aria-hidden /> Previous
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  disabled={!data.hasMore || page >= 199}
                  onClick={() => setPage((value) => Math.min(199, value + 1))}
                >
                  Next <ChevronRight size={15} aria-hidden />
                </button>
              </div>
              {page >= 199 && data.hasMore && (
                <p className="v4r-page-limit">
                  The 200-page browsing limit has been reached. This is not the
                  end of the deployment&apos;s request history.
                </p>
              )}
            </nav>
          </section>

          <section
            className="surface-panel v4r-journal"
            aria-label="Latest observed events"
          >
            <SectionHeader
              eyebrow="ONCHAIN JOURNAL"
              title="Latest observed events"
              description="Up to 25 events across the configured deployment, independent of the request page."
              action={
                <span className="v4r-count-chip">
                  <Activity size={13} aria-hidden /> {data.events.length} loaded
                </span>
              }
            />
            <p className="v4r-event-note">
              Approval, credit withdrawal, refund collection and Treasury
              forwarding are separate events. Hashes are commitments, not
              reconstructed brief or proof text.
            </p>
            {!data.events.length && (
              <div className="v4r-empty-events">
                <span className="v4r-event-icon">
                  <Activity size={21} aria-hidden />
                </span>
                <div>
                  <h3>No events observed yet</h3>
                  <p>
                    Indexed request and milestone events will appear here with
                    their contract, transaction and decoded parameters. An empty
                    journal does not assert zero activity on other deployments.
                  </p>
                </div>
              </div>
            )}
            <div className="v4r-event-list">
              {data.events.map((event) => (
                <details className="v4r-event" key={event.id}>
                  <summary>
                    <span className="v4r-event-icon">
                      <Activity size={17} aria-hidden />
                    </span>
                    <span className="v4r-event-name">
                      <strong>{event.name}</strong>
                      <small>{event.contractKind}</small>
                    </span>
                    <span className="v4r-event-block">
                      <Blocks size={13} aria-hidden />{" "}
                      {exactValue(event.blockNumber)}
                      <small>Log {event.logIndex}</small>
                    </span>
                    <ChevronDown
                      size={15}
                      className="v4r-event-chevron"
                      aria-hidden
                    />
                  </summary>
                  <div className="v4r-event-body">
                    <dl className="v4r-provenance">
                      <div className="v4r-full">
                        <dt>Emitting contract</dt>
                        <dd>
                          <code>{event.contract}</code>
                        </dd>
                      </div>
                      <div className="v4r-full">
                        <dt>Transaction hash</dt>
                        <dd>
                          <code>{event.transactionHash}</code>
                        </dd>
                      </div>
                    </dl>
                    {explorer && (
                      <a
                        className="subtle-link"
                        href={`${explorer}/tx/${event.transactionHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Inspect transaction{" "}
                        <ArrowUpRight size={14} aria-hidden />
                      </a>
                    )}
                    <h4>Decoded event parameters</h4>
                    {event.parameterNames.length ? (
                      <dl className="v4r-event-parameters">
                        {event.parameterNames.map((name, index) => (
                          <div key={`${name}:${index}`}>
                            <dt>
                              {name || `Parameter ${index + 1}`}
                              <small>{event.parameterTypes[index]}</small>
                            </dt>
                            <dd>
                              <code>{event.parameterValues[index]}</code>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p>No parameters recorded for this event.</p>
                    )}
                  </div>
                </details>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
