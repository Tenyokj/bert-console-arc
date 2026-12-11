import type { Metadata } from "next";
import { GraphConsole } from "@/components/GraphConsole";

export const metadata: Metadata = {
  title: "Query Studio",
  description:
    "Run read-only GraphQL queries against BERT Arc Testnet V2.4, V3.2 and V4 subgraphs.",
  alternates: { canonical: "/console" },
};

export default function ConsolePage() {
  return <GraphConsole />;
}
