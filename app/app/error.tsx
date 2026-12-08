"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * A read can fail for reasons the page cannot fix: the RPC is down, the realm
 * has not been deployed yet, or the node returned an error. Judges should see a
 * composed page and a way to diagnose it, not a framework stack trace.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="page">
      <div className="wrap" style={{ maxWidth: 760 }}>
        <div className="kicker" style={{ marginBottom: 18 }}>
          Read error
        </div>
        <h1 className="page-title">The chain did not answer.</h1>
        <p className="lede" style={{ marginTop: 20, maxWidth: "60ch" }}>
          This page reads the realm directly over JSON-RPC. The request failed
          before a pool could be rendered. The realm itself is unaffected, and
          the chain check page prints the node&apos;s own words.
        </p>

        <pre
          className="mono"
          style={{
            marginTop: 28,
            padding: 18,
            border: "1px solid var(--rule-2)",
            background: "var(--paper-2)",
            color: "var(--ink-2)",
            fontSize: 12,
            lineHeight: 1.7,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {error.message || "Unknown read error"}
        </pre>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}>
          <button className="btn" onClick={reset}>
            Try again <span className="btn__arr" aria-hidden>→</span>
          </button>
          <Link href="/chain-check" className="btn btn--line">
            Chain check <span className="btn__arr" aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
