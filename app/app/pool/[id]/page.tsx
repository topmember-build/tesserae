import Link from "next/link";
import { notFound } from "next/navigation";
import { AddressChip } from "@/components/AddressChip";
import { StatusMark } from "@/components/StatusMark";
import { Steps } from "@/components/Steps";
import { PoolActions } from "@/components/PoolActions";
import { Reveal } from "@/components/Reveal";
import { adapter } from "@/lib/adapter";
import { blocksUntil, fmtInt, shortHex } from "@/lib/format";
import { statusOf } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export default async function PoolPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const poolId = Number(id);
  if (!Number.isInteger(poolId) || poolId < 0) notFound();

  const [pool, height] = await Promise.all([
    adapter.getPool(poolId),
    adapter.currentHeight().catch(() => 0),
  ]);
  if (!pool) notFound();

  const status = statusOf(pool, height);
  const revealed = pool.entries.filter((e) => e.revealed).length;
  const winnerSet = new Set(pool.winners);

  return (
    <section className="page">
      <div className="wrap">
        <div className="crumbs">
          <Link href="/">Pools</Link>
          <span aria-hidden>/</span>
          <span className="mono">#{pool.id}</span>
        </div>

        <div className="title-row">
          <h1 className="page-title">{pool.title}</h1>
          <StatusMark status={status} />
        </div>

        <div className="meta-row">
          <span>
            Owner <AddressChip addr={pool.owner} />
          </span>
          <span>
            {status === "open" ? (
              <>
                Closes at <b>{fmtInt(pool.closesAt)}</b> · in{" "}
                {blocksUntil(pool.closesAt, height)}
              </>
            ) : (
              <>
                Closed at <b>{fmtInt(pool.closesAt)}</b>
              </>
            )}
          </span>
          <span>
            Slots <b>{pool.maxWinners}</b>
          </span>
          <span>
            Now at <b>{fmtInt(height)}</b>
          </span>
        </div>

        <div className="kpi-strip">
          <div className="kpi">
            <div className="kpi__n">{fmtInt(pool.entries.length)}</div>
            <div className="kpi__k">Entries</div>
          </div>
          <div className="kpi">
            <div className="kpi__n">{fmtInt(revealed)}</div>
            <div className="kpi__k">Revealed</div>
          </div>
          <div className="kpi">
            <div className="kpi__n">
              {pool.drawn ? fmtInt(pool.winners.length) : <span className="kpi__none">not yet</span>}
            </div>
            <div className="kpi__k">Winners</div>
          </div>
        </div>

        <div className="split">
          <div>
            <PoolActions pool={pool} height={height} />

            {pool.drawn ? (
              <Reveal>
                <div className="panel" style={{ marginBottom: 34 }}>
                  <div className="panel__head">
                    <span className="label">Selected, in rank order</span>
                    <span className="mono muted" style={{ fontSize: 10.5 }}>
                      seed {shortHex(pool.seed, 8)}
                    </span>
                  </div>

                  <div className="winners">
                    {pool.winners.map((w, i) => (
                      <div className="winner" key={w}>
                        <span className="winner__rank">{String(i + 1).padStart(2, "0")}</span>
                        <span>
                          <AddressChip addr={w} full />
                        </span>
                        <span className="winner__sq" aria-hidden />
                      </div>
                    ))}
                  </div>

                  <div className="seed" style={{ marginTop: 18 }}>
                    {pool.seed}
                  </div>

                  <div style={{ display: "flex", gap: 16, alignItems: "baseline", flexWrap: "wrap", marginTop: 20 }}>
                    <span className="label">Read it</span>
                    <span style={{ fontSize: 12.5, color: "var(--muted)", maxWidth: "48ch" }}>
                      The winner list is a deterministic function of this seed and
                      the revealed entries. Nothing above was chosen.
                    </span>
                  </div>
                </div>
              </Reveal>
            ) : null}

            {status === "closed" ? (
              <div className="panel panel--plain" style={{ marginBottom: 34, borderColor: "var(--rule)" }}>
                <div className="label" style={{ marginBottom: 10 }}>Awaiting draw</div>
                <p style={{ color: "var(--ink-2)", fontSize: 14.5, maxWidth: "58ch" }}>
                  The pool is closed and {fmtInt(revealed)} of{" "}
                  {fmtInt(pool.entries.length)}{" "}
                  {pool.entries.length === 1 ? "entrant has" : "entrants have"} revealed. Once at
                  least one secret is on chain, anyone can call{" "}
                  <span className="mono">Draw</span>. It does not matter who does.
                </p>
              </div>
            ) : null}

            <div className="block__head" style={{ marginBottom: 0 }}>
              <span className="label">Entries</span>
              <span className="mono muted" style={{ fontSize: 10.5 }}>
                one address, one entry
              </span>
            </div>

            {pool.entries.length === 0 ? (
              <div className="empty">Nobody has entered yet.</div>
            ) : (
              <div className="ledger-wrap">
                <table className="ledger">
                  <thead>
                    <tr>
                      <th className="num" style={{ width: 54 }}>#</th>
                      <th>Address</th>
                      <th style={{ width: 118 }}>Committed</th>
                      <th style={{ width: 104 }}>Revealed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pool.entries.map((e, i) => (
                      <tr key={e.addr} className={winnerSet.has(e.addr) ? "row--winner" : undefined}>
                        <td className="num">{String(i + 1).padStart(2, "0")}</td>
                        <td><AddressChip addr={e.addr} /></td>
                        <td>{e.committed ? <span className="tick">yes</span> : <span className="dash">no</span>}</td>
                        <td>{e.revealed ? <span className="tick">yes</span> : <span className="dash">no</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <aside className="aside">
            <div className="panel panel--plain" style={{ borderColor: "var(--rule)" }}>
              <div className="label" style={{ marginBottom: 12 }}>Lifecycle</div>
              <Steps status={status} />
            </div>

            <p className="note" style={{ marginTop: 0 }}>
              No admin function can edit an entry, move the closing height, or draw
              twice. Those are the three things an organiser would need in order to
              cheat.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
