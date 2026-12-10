"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { adapter } from "@/lib/adapter";
import { blocksUntil, fmtInt, shortAddr } from "@/lib/format";
import { statusOf, type Pool } from "@/lib/types";
import {
  downloadSecret,
  loadSecret,
  randomSecret,
  saveSecret,
  sha256,
  toHex,
} from "@/lib/commitment";

type Phase = "idle" | "sending" | "waiting" | "ok" | "error";

export function PoolActions({ pool, height }: { pool: Pool; height: number }) {
  const router = useRouter();
  const [addr, setAddr] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [secretHex, setSecretHex] = useState<string | null>(null);
  const [drawArmed, setDrawArmed] = useState(false);

  const status = statusOf(pool, height);
  const mine = addr ? pool.entries.find((e) => e.addr === addr) : undefined;
  const revealed = pool.entries.filter((e) => e.revealed).length;
  const unrevealed = pool.entries.length - revealed;
  const busy = phase === "sending" || phase === "waiting";
  const preview = adapter.mode === "mock";

  useEffect(() => {
    setAddr(adapter.address());
    const s = loadSecret(pool.id);
    setSecretHex(s?.hex ?? null);
  }, [pool.id]);

  /** A tx is signed in the wallet, then mined. Nothing is true until it is. */
  async function run(fn: () => Promise<unknown>, label: string) {
    setError(null);
    setNote(null);
    setPhase("sending");
    try {
      await fn();
      setPhase("waiting");
      setNote(`${label} sent. Waiting for the next blocks…`);
      for (let i = 0; i < 12; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        router.refresh();
      }
      setPhase("ok");
      setNote(`${label} confirmed.`);
    } catch (e) {
      setPhase("error");
      setError(e instanceof Error ? e.message : "transaction failed");
    }
  }

  return (
    <div
      className="panel panel--plain"
      style={{ marginBottom: 34, borderColor: "var(--rule)" }}
    >
      <div className="panel__head">
        <span className="label">
          {pool.drawn ? "Settled" : addr ? <>You · {shortAddr(addr)}</> : "Take part"}
        </span>
        {status === "open" ? (
          <span className="mono muted" style={{ fontSize: 10.5 }}>
            closes in {blocksUntil(pool.closesAt, height)}
          </span>
        ) : null}
      </div>

      {pool.drawn ? (
        <p style={{ fontSize: 14, lineHeight: 1.6, color: "var(--ink-2)", maxWidth: "58ch" }}>
          Drawn from {fmtInt(revealed)} revealed{" "}
          {revealed === 1 ? "entry" : "entries"}
          {pool.entries.length > revealed
            ? `, with ${fmtInt(pool.entries.length - revealed)} excluded for never revealing`
            : ""}
          . The winner list below is a function of the seed and those entries.
          Nothing else went into it.
        </p>
      ) : preview ? (
        <p
          style={{
            fontSize: 12.5,
            lineHeight: 1.6,
            color: "var(--muted)",
            borderLeft: "1px solid var(--rule)",
            paddingLeft: 14,
            marginBottom: 20,
          }}
        >
          Preview data. Entering, committing and drawing happen on chain. Set{" "}
          <span className="mono">NEXT_PUBLIC_TESSERAE_MODE=chain</span> and the realm
          path to enable them.
        </p>
      ) : null}

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginTop: 18 }}>
        {!addr && !preview ? (
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const a = await adapter.connect();
                setAddr(a);
              }, "Connection")
            }
          >
            Connect wallet <span className="btn__arr" aria-hidden>→</span>
          </button>
        ) : null}

        {addr && status === "open" && !mine ? (
          <button className="btn" disabled={busy} onClick={() => run(() => adapter.enter(pool.id), "Entry")}>
            Enter this pool <span className="btn__arr" aria-hidden>→</span>
          </button>
        ) : null}

        {addr && status === "open" && mine && !mine.committed ? (
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const secret = randomSecret();
                const commit = await sha256(secret);
                await adapter.commit(pool.id, commit);
                const hex = toHex(secret);
                saveSecret(pool.id, hex);
                setSecretHex(hex);
              }, "Commitment")
            }
          >
            Commit a secret <span className="btn__arr" aria-hidden>→</span>
          </button>
        ) : null}

        {addr && status !== "open" && mine && !mine.revealed && secretHex ? (
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              run(() => adapter.reveal(pool.id, hexToBytes(secretHex)), "Reveal")
            }
          >
            Reveal your secret <span className="btn__arr" aria-hidden>→</span>
          </button>
        ) : null}

        {status !== "open" && !pool.drawn && revealed > 0 ? (
          <button
            className="btn btn--line"
            disabled={busy || preview || !addr}
            onClick={() => {
              if (unrevealed > 0) {
                setDrawArmed(true);
                return;
              }
              run(() => adapter.draw(pool.id), "Draw");
            }}
          >
            Draw winners
          </button>
        ) : null}

        {pool.drawn ? (
          <Link href={`/pool/${pool.id}/proof`} className="btn">
            Open the proof <span className="btn__arr" aria-hidden>→</span>
          </Link>
        ) : null}

        {secretHex && mine && !mine.revealed ? (
          <>
            <button
              type="button"
              className="text-link"
              onClick={() => downloadSecret(pool.id, secretHex, pool.title)}
              style={{ background: "none", border: 0, borderBottom: "1px solid var(--rule)", cursor: "pointer", padding: 0, font: "inherit" }}
            >
              Download your secret
            </button>
          </>
        ) : null}
      </div>

      {drawArmed && unrevealed > 0 && !pool.drawn ? (
        <div
          className="panel panel--plain"
          style={{ marginTop: 16, padding: "16px 18px", borderColor: "var(--accent)" }}
        >
          <div className="label" style={{ marginBottom: 8 }}>
            Draw now?
          </div>
          <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "var(--ink-2)", maxWidth: "58ch", marginBottom: 14 }}>
            {fmtInt(unrevealed)} of {fmtInt(pool.entries.length)}{" "}
            {unrevealed === 1 ? "entry has" : "entries have"} not revealed. Drawing
            now excludes {unrevealed === 1 ? "it" : "them"} permanently, and the
            pool cannot be drawn again. Reveals stay open until someone draws.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              className="btn"
              disabled={busy || preview || !addr}
              onClick={() => {
                setDrawArmed(false);
                run(() => adapter.draw(pool.id), "Draw");
              }}
            >
              Draw and exclude {fmtInt(unrevealed)}
            </button>
            <button
              className="btn btn--line"
              type="button"
              onClick={() => setDrawArmed(false)}
            >
              Wait for reveals
            </button>
          </div>
        </div>
      ) : null}

      {mine ? (
        <div style={{ display: "flex", gap: 22, flexWrap: "wrap", marginTop: 18, fontSize: 12.5, color: "var(--muted)" }}>
          <span>
            Your entry:{" "}
            <span className={mine.committed ? "tick" : ""}>
              {mine.committed ? "committed" : "not committed"}
            </span>{" "}
            ·{" "}
            <span className={mine.revealed ? "tick" : ""}>
              {mine.revealed ? "revealed" : "not revealed"}
            </span>
          </span>
          {mine.committed && !secretHex && !mine.revealed ? (
            <span style={{ color: "var(--warn)" }}>
              the secret for this entry is not in this browser
            </span>
          ) : null}
        </div>
      ) : null}

      {note || error ? (
        <div
          className={error ? "verdict verdict--bad" : "verdict verdict--ok"}
          style={{ marginTop: 20, padding: "14px 16px" }}
        >
          <p
            className="mono"
            style={{
              fontSize: 11.5,
              lineHeight: 1.6,
              color: error ? "var(--bad)" : "var(--ink-2)",
              whiteSpace: "pre-wrap",
            }}
          >
            {error ?? note}
          </p>
        </div>
      ) : null}

      {!pool.drawn && status !== "open" ? (
        <p style={{ marginTop: 16, fontSize: 12.5, color: "var(--muted)" }}>
          {fmtInt(revealed)} of {fmtInt(pool.entries.length)} entries revealed. Only
          revealed entries can win; anyone may call the draw.
          {unrevealed > 0 ? (
            <>
              {" "}
              Drawing now would exclude{" "}
              {unrevealed === 1 ? "the other entry" : `the other ${fmtInt(unrevealed)} entries`}.
            </>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}
