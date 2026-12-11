import Link from "next/link";
import { notFound } from "next/navigation";
import { AddressChip } from "@/components/AddressChip";
import { VerifyPanel } from "@/components/VerifyPanel";
import { Reveal } from "@/components/Reveal";
import { adapter } from "@/lib/adapter";
import { fmtInt, shortHex } from "@/lib/format";
import { verifyPool } from "@/lib/verify";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export default async function ProofPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const poolId = Number(id);
  if (!Number.isInteger(poolId) || poolId < 0) notFound();

  const pool = await adapter.getPool(poolId);
  if (!pool) notFound();

  if (!pool.drawn) {
    return (
      <section className="page">
        <div className="wrap">
          <div className="crumbs">
            <Link href="/">Pools</Link>
            <span aria-hidden>/</span>
            <Link href={`/pool/${pool.id}`} className="mono">#{pool.id}</Link>
            <span aria-hidden>/</span>
            <span>proof</span>
          </div>
          <h1 className="page-title">Not drawn yet.</h1>
          <p className="lede" style={{ marginTop: 18 }}>
            A proof only exists once winners do. Close the pool, reveal, and draw
            first. This page fills itself in from chain data.
          </p>
          <Link href={`/pool/${pool.id}`} className="btn" style={{ marginTop: 28 }}>
            Back to the pool <span className="btn__arr" aria-hidden>→</span>
          </Link>
        </div>
      </section>
    );
  }

  const eligible = pool.entries.filter((e) => e.revealed);
  const withheld = pool.entries.length - eligible.length;

  /*
   * Computed on the server as well, so the verdict is correct in the HTML
   * itself: for link previews, for a reader with JS off, and for the first
   * frame. The browser still recomputes on every edit, which is the demo.
   */
  const initial = await verifyPool({
    seed: pool.seed,
    winners: pool.winners,
    maxWinners: pool.maxWinners,
    entries: pool.entries,
  });

  return (
    <section className="page">
      <div className="wrap">
        <div className="crumbs">
          <Link href="/">Pools</Link>
          <span aria-hidden>/</span>
          <Link href={`/pool/${pool.id}`} className="mono">#{pool.id}</Link>
          <span aria-hidden>/</span>
          <span>proof</span>
        </div>

        <div className="kicker" style={{ marginBottom: 18 }}>Proof of draw</div>
        <div className="title-row">
          <h1 className="page-title">{pool.title}</h1>
        </div>

        <div className="meta-row">
          <span>
            Seed <b>{shortHex(pool.seed, 14)}</b>
          </span>
          <span>
            Eligible <b>{fmtInt(eligible.length)}</b>
          </span>
          {withheld > 0 ? (
            <span>
              Withheld <b>{fmtInt(withheld)}</b>
            </span>
          ) : null}
          <span>
            Slots <b>{pool.maxWinners}</b>
          </span>
        </div>

        <div className="split" style={{ marginTop: 36 }}>
          <div>
            <VerifyPanel
              seed={pool.seed}
              winners={pool.winners}
              maxWinners={pool.maxWinners}
              entries={pool.entries}
              initial={initial}
            />

            <Reveal>
              <div className="panel panel--plain" style={{ borderColor: "var(--rule)", marginTop: 26 }}>
                <div className="panel__head">
                  <span className="label">Published winners</span>
                  <span className="mono muted" style={{ fontSize: 10.5 }}>
                    {pool.winners.length} of {eligible.length}
                  </span>
                </div>

                <div className="winners">
                  {pool.winners.map((w, i) => (
                    <div className="winner" key={w}>
                      <span className="winner__rank">{String(i + 1).padStart(2, "0")}</span>
                      <AddressChip addr={w} full />
                      <span className="winner__sq" aria-hidden />
                    </div>
                  ))}
                </div>

                {withheld > 0 ? (
                  <p className="note">
                    {fmtInt(withheld)} entrant{withheld === 1 ? "" : "s"} never
                    revealed and are excluded. An unrevealed entry cannot be proven,
                    so it cannot win, and it cannot sit in the pool hoping to.
                  </p>
                ) : null}
              </div>
            </Reveal>
          </div>

          <aside className="aside">
            <div className="panel panel--plain" style={{ borderColor: "var(--rule)" }}>
              <div className="label" style={{ marginBottom: 14 }}>What this proves</div>
              <ol
                style={{
                  margin: 0,
                  paddingLeft: 16,
                  fontSize: 13.5,
                  color: "var(--ink-2)",
                  lineHeight: 1.8,
                }}
              >
                <li>The seed came from the revealed secrets, not from an admin.</li>
                <li>Each address maps to exactly one rank under that seed.</li>
                <li>The winners are the lowest ranks, not a choice.</li>
                <li>Editing the seed recomputes every rank, above.</li>
              </ol>
            </div>

            <Link href={`/pool/${pool.id}`} className="btn btn--line" style={{ justifyContent: "center" }}>
              Back to the pool
            </Link>
          </aside>
        </div>
      </div>
    </section>
  );
}
