import type { Metadata } from "next";
import { SponsoredRequests } from "@/components/SponsoredRequests";

export const metadata: Metadata = {
  title: "V4 Sponsored Requests",
  description:
    "Read-only sponsored request history, milestone activity and RPC reconciliation. Local candidate; no public V4 deployment implied.",
  alternates: { canonical: "/requests" },
};
export default function Page() {
  return <SponsoredRequests />;
}
