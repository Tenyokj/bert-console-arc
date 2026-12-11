import type { Metadata } from "next";
import { FundingPage } from "@/components/ExplorerPages";

export const metadata: Metadata = {
  title: "V2.4 Funding",
  description:
    "Explore BERT V2.4 treasury accounting, ideas, rounds and grant execution on Arc Testnet.",
  alternates: { canonical: "/funding" },
};

export default function Page() {
  return <FundingPage />;
}
