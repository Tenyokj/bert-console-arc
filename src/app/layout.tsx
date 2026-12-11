import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { ProtocolProvider } from "@/components/ProtocolProvider";
import { siteUrl } from "@/lib/site";
import { consoleVersionLabel } from "@/lib/version";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `BERT Console | ${consoleVersionLabel}`,
    template: "%s | BERT Console",
  },
  description:
    "Explore BERT V2.4 funding, V3.2 communities and V4 sponsored delivery on Arc Testnet. Public read-only beta.",
  icons: { icon: "/bert-logo.png", apple: "/bert-logo.png" },
  openGraph: {
    title: `BERT Console | ${consoleVersionLabel}`,
    description:
      "A public read-only view of BERT funding, communities, contracts and indexed activity on Arc Testnet.",
    url: siteUrl,
    siteName: "BERT Console",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ProtocolProvider>
          <AppShell>{children}</AppShell>
        </ProtocolProvider>
      </body>
    </html>
  );
}
