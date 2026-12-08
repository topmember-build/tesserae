import Link from "next/link";
import { StatusMark } from "./StatusMark";
import { blocksUntil, fmtInt, shortAddr } from "@/lib/format";
import { statusOf, type Pool } from "@/lib/types";

export function PoolRow({ pool, height, index }: { pool: Pool; height: number; index: number }) {
  const status = statusOf(pool, height);
  const revealed = pool.entries.filter((e) => e.revealed).length;

  return (
    <Link href={`/pool/${pool.id}`} className="pool-row">
      <span className="pool-row__idx">{String(index + 1).padStart(2, "0")}</span>

      <span>
        <span className="pool-row__title">{pool.title}</span>
        <span className="pool-row__meta">
          <StatusMark status={status} />
          <span>
            by <span className="mono">{shortAddr(pool.owner)}</span>
          </span>
          <span className="nowrap">
            {status === "open"
              ? `closes in ${blocksUntil(pool.closesAt, height)}`
              : `closed at ${fmtInt(pool.closesAt)}`}
          </span>
          <span className="nowrap">
            {pool.maxWinners} winner slot{pool.maxWinners === 1 ? "" : "s"}
          </span>
        </span>
      </span>

      <span className="pool-row__nums">
        <span>
          entries
          <b>{fmtInt(pool.entries.length)}</b>
        </span>
        <span>
          revealed
          <b>{fmtInt(revealed)}</b>
        </span>
        <span>
          drawn
          <b>{pool.drawn ? fmtInt(pool.winners.length) : "no"}</b>
        </span>
      </span>

      <span className="pool-row__arr" aria-hidden>
        →
      </span>
    </Link>
  );
}
