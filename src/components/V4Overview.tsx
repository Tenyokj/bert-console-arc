"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText, ShieldCheck, Wallet } from "lucide-react";
import { useProtocol } from "./ProtocolProvider";
import {
  Amount,
  ErrorPanel,
  LoadingPanel,
  SectionHeader,
  StateBadge,
} from "./ui";
import type { V4Snapshot } from "@/lib/v4-indexer";
import "./sponsored-requests.css";

export function V4Overview() {
  const { health } = useProtocol();
  const checkedAt = health?.checkedAt;
  const [result, setResult] = useState<{
    at: string;
    data?: V4Snapshot;
    error?: string;
  }>();
  useEffect(() => {
    if (!checkedAt) return;
    const controller = new AbortController();
    void fetch("/api/v4", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok || !body.data)
          throw new Error(body.error || "V4 unavailable");
        if (!controller.signal.aborted)
          setResult({ at: checkedAt, data: body.data });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResult({ at: checkedAt, error: String(error.message || error) });
      });
    return () => controller.abort();
  }, [checkedAt]);
  const current = result?.at === checkedAt ? result : undefined;
  const data = current?.data;
  return (
    <section
      className="surface-panel v4-overview"
      style={{ padding: "clamp(20px, 3vw, 32px)", marginBottom: 24 }}
    >
      <SectionHeader
        eyebrow="SPONSORED DELIVERY / V4"
        title="Briefs, builders and earned payouts."
        description="A separate, immutable order flow. These counters cover observed events for the configured registry, not every BERT deployment."
        action={
          <Link className="secondary-button" href="/requests">
            Explore V4 <ArrowRight size={16} />
          </Link>
        }
      />
      {current?.error ? (
        <ErrorPanel title="V4 could not be confirmed" detail={current.error} />
      ) : !data ? (
        <LoadingPanel text="Confirming the V4 index against Arc RPC..." />
      ) : (
        <>
          <div className="stats-grid">
            {[
              {
                label: "Requests observed",
                value: data.observed.observedRequests,
                icon: FileText,
              },
              {
                label: "Completed escrows",
                value: data.observed.observedCompleted,
                icon: ShieldCheck,
              },
              {
                label: "Approved milestone budget",
                value: data.observed.observedApprovedGross,
                icon: Wallet,
                money: true,
              },
            ].map(({ label, value, icon: Icon, money }) => (
              <article className="metric-card" key={label}>
                <div className="metric-top">
                  <span>{label}</span>
                  <span className="metric-icon violet">
                    <Icon size={18} />
                  </span>
                </div>
                <strong>{money ? <Amount value={value} /> : value}</strong>
                <p className="muted">
                  {money
                    ? "Accepted gross; not executor withdrawals"
                    : "From the configured index start blocks"}
                </p>
              </article>
            ))}
          </div>
          <div className="hero-proof">
            <StateBadge
              label={
                data.status === "verified"
                  ? "Page reconciled with RPC"
                  : "Indexer lagging"
              }
              tone={data.status === "verified" ? "success" : "warning"}
            />
            <span>Block {data.block.toLocaleString("en-US")}</span>
          </div>
          <p className="muted">
            These counters describe observed records, not an audit or proof of
            delivery quality. A completed escrow does not prove every credit
            was withdrawn. Treasury beneficiary releases are not V4-specific payouts.
          </p>
        </>
      )}
    </section>
  );
}
