import Link from "next/link";
import { adapter } from "@/lib/adapter";
import { PoolRow } from "@/components/PoolRow";
import { Mosaic } from "@/components/Mosaic";
import { CountUp } from "@/components/CountUp";
import { Reveal } from "@/components/Reveal";
import { fmtInt } from "@/lib/format";
import type { Pool } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export default async function Home() {
  const [listed, height] = await Promise.all([
    adapter
      .listPools()
      .then((pools) => ({ pools, error: null as string | null }))
      .catch((e: unknown) => ({
        pools: [] as Pool[],
        error: e instanceof Error ? e.message : "the realm did not answer",
      })),
    adapter.currentHeight().catch(() => 0),
  ]);
  const pools = listed.pools;

  const entries = pools.reduce((n, p) => n + p.entries.length, 0);
  const reveals = pools.reduce(
    (n, p) => n + p.entries.filter((e) => e.revealed).length,
    0,
  );
  const drawn = pools.filter((p) => p.drawn).length;

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="hero__grid">
            <div className="hero__copy">
              <div className="kicker">Provably fair selection · Gno.land</div>

              <h1 className="display">
                <span className="line">
                  <span style={{ ["--d" as string]: "80ms" } as React.CSSProperties}>
                    A draw
                  </span>
                </span>
                <span className="line">
                  <span style={{ ["--d" as string]: "170ms" } as React.CSSProperties}>
                    <em>nobody</em> runs.
                  </span>
                </span>
              </h1>

              <div className="hero__sub">
                <p className="lede">
                  Every giveaway, grant round and jury pick asks you to trust the
                  organiser. Tesserae replaces that with a hash: commit a secret
                  before the pool closes, reveal it after, and anyone, including
                  the person who lost, can recompute the result.
                </p>
              </div>

              <div className="cta-row">
                <Link href="#pools" className="btn">
                  Browse pools <span className="btn__arr" aria-hidden>→</span>
                </Link>
                <Link href="#method" className="text-link">
                  How a draw works <span className="btn__arr" aria-hidden>→</span>
                </Link>
              </div>
            </div>

            <div style={{ paddingBottom: 6 }}>
              <Mosaic />
            </div>
          </div>

          <div className="stat-strip">
            <div className="stat">
              <div className="stat__n"><CountUp to={pools.length} /></div>
              <div className="stat__k">Pools</div>
            </div>
            <div className="stat">
              <div className="stat__n"><CountUp to={entries} /></div>
              <div className="stat__k">Entries</div>
            </div>
            <div className="stat">
              <div className="stat__n"><CountUp to={reveals} /></div>
              <div className="stat__k">Secrets revealed</div>
            </div>
            <div className="stat">
              <div className="stat__n"><CountUp to={drawn} /></div>
              <div className="stat__k">Draws settled</div>
            </div>
          </div>
        </div>
      </section>

      <section className="block" id="pools">
        <div className="wrap block__grid">
          <div className="block__rail">
            <span className="label">01 / Pools</span>
            <span className="mono muted" style={{ fontSize: 11 }}>
              height {fmtInt(height)}
            </span>
          </div>

          <div>
            <div className="block__head">
              <h2 className="title">Open and settled pools</h2>
              <Link href="/new" className="text-link nowrap">
                Open a pool <span className="btn__arr" aria-hidden>→</span>
              </Link>
            </div>

            {listed.error ? (
              <div className="empty" style={{ borderColor: "var(--bad)" }}>
                <span className="label" style={{ color: "var(--bad)" }}>
                  Realm read failed
                </span>
                <p style={{ margin: "10px 0 12px", color: "var(--ink-2)" }}>
                  {listed.error}
                </p>
                <Link href="/chain-check" className="text-link">
                  Open the chain check <span className="btn__arr" aria-hidden>→</span>
                </Link>
              </div>
            ) : pools.length === 0 ? (
              <div className="empty">
                No pools yet. The first one takes about a minute.
              </div>
            ) : (
              <div className="pool-list">
                {pools.map((p, i) => (
                  <Reveal key={p.id}>
                    <PoolRow pool={p} height={height} index={i} />
                  </Reveal>
                ))}
              </div>
            )}

            <p className="note">
              A closed pool stops taking entries at its height, and a drawn pool
              cannot be drawn again. Those two rules are the product.
            </p>
          </div>
        </div>
      </section>

      <section className="block" id="method">
        <div className="wrap block__grid">
          <div className="block__rail">
            <span className="label">02 / Method</span>
          </div>

          <div>
            <div className="block__head">
              <h2 className="title">Four steps, one of them is yours</h2>
            </div>

            <div style={{ display: "grid" }}>
              {[
                {
                  n: "01",
                  t: "Commit",
                  b: "Each entrant publishes sha256(secret) before the pool closes. Their number is fixed and hidden at the same moment: neither the organiser nor the entrant can move it afterwards.",
                  a: "sha256(secret)",
                },
                {
                  n: "02",
                  t: "Reveal",
                  b: "After the close, each entrant publishes the secret. The chain checks it against the commitment made earlier. An entry that never reveals is removed from the draw, because it cannot be proven.",
                  a: "verify(commit) = true",
                },
                {
                  n: "03",
                  t: "Draw",
                  b: "Every reveal is folded, in entry order, into one seed. Each eligible address gets a rank from that seed, and the lowest ranks win. Nobody picks; the arithmetic does.",
                  a: "rank = sha256(seed · address)",
                },
                {
                  n: "04",
                  t: "Verify",
                  b: "The proof page re-runs the draw in your browser from public data, and the realm re-runs it on chain. Edit a single character of the seed and every rank is recomputed.",
                  a: "identical output",
                },
              ].map((s) => (
                <Reveal key={s.n}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "54px minmax(0, 1fr) 210px",
                      gap: 24,
                      padding: "26px 0",
                      borderBottom: "1px solid var(--rule-2)",
                      alignItems: "start",
                    }}
                  >
                    <span className="mono" style={{ fontSize: 11, color: "var(--accent)" }}>
                      {s.n}
                    </span>
                    <span>
                      <span
                        style={{
                          display: "block",
                          fontFamily: "var(--serif)",
                          fontSize: 24,
                          marginBottom: 8,
                          letterSpacing: "-0.01em",
                        }}
                      >
                        {s.t}
                      </span>
                      <span style={{ color: "var(--ink-2)", fontSize: 14.5, lineHeight: 1.6 }}>
                        {s.b}
                      </span>
                    </span>
                    <span
                      className="mono muted"
                      style={{ fontSize: 11, textAlign: "right", paddingTop: 6, wordBreak: "break-all" }}
                    >
                      {s.a}
                    </span>
                  </div>
                </Reveal>
              ))}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "54px minmax(0, 1fr)",
                gap: 24,
                paddingTop: 30,
              }}
            >
              <span className="mono" style={{ fontSize: 11, color: "var(--bad)" }}>
                !
              </span>
              <div>
                <span className="label" style={{ color: "var(--bad)" }}>
                  Residual risk, stated rather than hidden
                </span>
                <p style={{ marginTop: 10, color: "var(--ink-2)", fontSize: 14.5, maxWidth: "62ch" }}>
                  The last person to reveal can compute both outcomes (reveal, or
                  withhold and reshuffle the seed) and keep the better one.
                  Withholding removes them from the draw, but it does change the
                  seed. The fix is mixing a future block hash or an external beacon
                  into the seed; until then, this is the honest limit of commit and
                  reveal.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="block">
        <div className="wrap block__grid">
          <div className="block__rail">
            <span className="label">03 / Why on chain</span>
          </div>
          <div>
            <h2 className="title" style={{ maxWidth: "20ch", marginBottom: 20 }}>
              A fairness guarantee cannot be hosted by the party it protects you
              from.
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) minmax(0, 380px)",
                gap: 56,
                alignItems: "start",
              }}
              className="why-grid"
            >
              <div>
                <p className="lede">
                  A database is controlled by an operator. Here the entries, the
                  commitments and the result are all public state, the draw is a
                  pure function of that state, and{" "}
                  <span className="mono">Verify(id)</span> stays callable forever.
                  There is no admin function that can edit an entry, move the
                  closing height, or draw twice.
                </p>
                <div className="cta-row" style={{ marginTop: 30 }}>
                  <Link href="/new" className="btn">
                    Open a pool <span className="btn__arr" aria-hidden>→</span>
                  </Link>
                  <Link href="/#pools" className="text-link">
                    See one that has settled{" "}
                    <span className="btn__arr" aria-hidden>→</span>
                  </Link>
                </div>
              </div>

              <div>
                <div className="panel__head" style={{ marginBottom: 0 }}>
                  <span className="label">State-changing functions</span>
                  <span className="mono muted" style={{ fontSize: 10 }}>5</span>
                </div>
                <div className="mut">
                  {[
                    ["Create", "Writes the title, closing height and winner count once.", "anyone · fixed forever"],
                    ["Enter", "Adds the caller. One entry per address.", "anyone · once"],
                    ["Commit", "Stores sha256(secret) for the caller's entry.", "entrant · before close"],
                    ["Reveal", "Checks the secret against the commitment.", "entrant · after close"],
                    ["Draw", "Folds the reveals into a seed and ranks the field.", "anyone · once"],
                  ].map(([name, body, guard]) => (
                    <div className="mut-row" key={name}>
                      <span className="mut-row__name">{name}</span>
                      <span className="mut-row__body">{body}</span>
                      <span className="mut-row__guard">{guard}</span>
                    </div>
                  ))}
                </div>
                <p className="hint" style={{ marginTop: 12 }}>
                  Not one of them can remove an entry, change a setting, or run a
                  second draw. Read the source in the realm.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
