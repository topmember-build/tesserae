import type { Metadata } from "next";
import { Instrument_Serif, Inter_Tight, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { NodeBanner } from "@/components/NodeBanner";
import { realmUrl } from "@/lib/adapter";

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const sans = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tesserae: a draw nobody runs",
  description:
    "Commit a secret before the pool closes, reveal it after, and anyone can recompute the draw. No admin key. No redraw.",
  openGraph: {
    title: "Tesserae: a draw nobody runs",
    description:
      "Provably fair selection on Gno.land. Commit, reveal, draw, verify.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const realm = realmUrl();
  const repo = process.env.NEXT_PUBLIC_REPO_URL ?? null;
  const preview = process.env.NEXT_PUBLIC_TESSERAE_MODE !== "chain";

  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <Header realm={realm} preview={preview} />
        {preview ? null : <NodeBanner realm={realm} />}
        <main id="top">{children}</main>
        <Footer realm={realm} repo={repo} />
      </body>
    </html>
  );
}
