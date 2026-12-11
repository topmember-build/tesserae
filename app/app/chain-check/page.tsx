import Link from "next/link";
import { adapter, realmUrl } from "@/lib/adapter";
import { nodeStatus, qeval, realmPath, rpcUrl } from "@/lib/rpc";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * The page you open when nothing renders.
 *
 * Deploy day, three things can be wrong at once: the env var, the realm path, or
 * the node. This prints all three with the node's own error text instead of a
 * generic failure.
 */
export default async function ChainCheckPage() {
  const [status, pools] = await Promise.all([
    nodeStatus(),
    qeval("JSONAll()").catch((e: unknown) => ({
      ok: false,
      text: "",
      error: e instanceof Error ? e.message : "query failed",
    })),
  ]);

  const rows: [string, string, boolean][] = [
    ["Mode", adapter.mode, adapter.mode === "chain"],
    ["RPC", rpcUrl() ?? "(not set)", !!rpcUrl()],
    ["Realm path", realmPath() ?? "(not set)", !!realmPath()],
    ["Node reachable", status.ok ? "yes" : (status.error ?? "no"), status.ok],
    ["Chain id", status.chainId ?? "unknown", !!status.chainId],
    ["Latest height", status.height ? String(status.height) : "unknown", !!status.height],
    ["Realm JSONAll()", pools.ok ? "returns data" : (pools.error ?? "failed"), pools.ok],
  ];

  const gnoweb = realmUrl();
  const failing = rows.filter(([, , ok]) => !ok).length;

  return (
    <section className="page">
      <div className="wrap">
        <div className="crumbs">
          <Link href="/">Pools</Link>
          <span aria-hidden>/</span>
          <span>chain check</span>
        </div>

        <div className="kicker" style={{ marginBottom: 18 }}>Diagnostics</div>
        <h1 className="page-title" style={{ marginBottom: 16 }}>Chain check</h1>
        <p className="lede" style={{ marginBottom: 34 }}>
          {failing === 0
            ? "All three moving parts answer. If the app still looks wrong, the problem is above this layer."
            : "This page says which of the three moving parts failed, using the node's own words."}
        </p>

        <div style={{ borderTop: "1px solid var(--rule)" }}>
          {rows.map(([k, v, ok]) => (
            <div
              key={k}
              style={{
                display: "grid",
                gridTemplateColumns: "220px minmax(0, 1fr)",
                gap: 24,
                padding: "13px 0",
                borderBottom: "1px solid var(--rule-2)",
                alignItems: "baseline",
              }}
            >
              <span className="label">{k}</span>
              <span
                className="mono"
                style={{
                  fontSize: 12,
                  color: ok ? "var(--ink-2)" : "var(--bad)",
                  wordBreak: "break-all",
                }}
              >
                {v}
              </span>
            </div>
          ))}
        </div>

        {pools.ok && pools.text ? (
          <div style={{ marginTop: 34 }}>
            <div className="label" style={{ marginBottom: 12 }}>Raw JSONAll()</div>
            <pre
              className="mono"
              style={{
                margin: 0,
                fontSize: 11,
                lineHeight: 1.7,
                color: "var(--ink-2)",
                background: "var(--paper-2)",
                border: "1px solid var(--rule-2)",
                padding: 16,
                maxHeight: 340,
                overflow: "auto",
                whiteSpace: "pre-wrap",
                wordBreak: "break-all",
              }}
            >
              {pools.text.slice(0, 4000)}
            </pre>
          </div>
        ) : null}

        {gnoweb ? (
          <a
            href={gnoweb}
            className="btn btn--line"
            target="_blank"
            rel="noreferrer"
            style={{ marginTop: 30 }}
          >
            Open the realm in gnoweb <span className="btn__arr" aria-hidden>↗</span>
          </a>
        ) : null}
      </div>
    </section>
  );
}
