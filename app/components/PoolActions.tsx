"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { adapter } from "@/lib/adapter";
import { blocksUntil, fmtInt, shortAddr } from "@/lib/format";
import { statusOf, type Pool } from "@/lib/types";
import { txOutcome } from "@/lib/rpc";
import {
  downloadSecret,
  fromHex,
  loadSecret,
  parseSecret,
  randomSecret,
  saveSecret,
  sha256,
  toHex,
} from "@/lib/commitment";

type Phase = "idle" | "sending" | "waiting" | "ok" | "error";

const POLLS = 16;
const POLL_MS = 1400;

export function PoolActions({ pool, height }: { pool: Pool; height: number }) {
  const router = useRouter();
  const [addr, setAddr] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [secretHex, setSecretHex] = useState<string | null>(null);
  const [pasting, setPasting] = useState(false);
  const [pasteValue, setPasteValue] = useState("");
  const [drawArmed, setDrawArmed] = useState(false);

  const status = statusOf(pool, height);
  const mine = addr ? pool.entries.find((e) => e.addr === addr) : undefined;
  const revealed = pool.entries.filter((e) => e.revealed).length;
  const unrevealed = pool.entries.length - revealed;
  const busy = phase === "sending" || phase === "waiting";
  const preview = adapter.mode === "mock";

  useEffect(() => {
    setAddr(adapter.address());
  }, []);

  useEffect(() => {
    const s = loadSecret(pool.id, addr);
    setSecretHex(s?.hex ?? null);
    setPasting(false);
    setPasteValue("");
  }, [pool.id, addr]);

  async function connect() {
    setError(null);
    setNote(null);
    setPhase("sending");
    try {
      const a = await adapter.connect();
      setAddr(a);
      setPhase("idle");
    } catch (e) {
      setPhase("error");
      setError(e instanceof Error ? e.message : "wallet connection failed");
    }
  }

  /**
   * Send a transaction, then wait until the realm's own state shows it.
   *
   * A wallet receipt is not proof. Gno mines a failed realm call and still
   * reports the transaction as successful, so the only honest confirmation is
   * reading the pool back and finding the change.
   */
  async function run(
    fn: () => Promise<string | null>,
    label: string,
    done: () => Promise<boolean>,
  ) {
    setError(null);
    setNote(null);
    setPhase("sending");
    setPasteValue("");
    setPasting(false);

    let hash: string | null = null;
    try {
      hash = await fn();
    } catch (e) {
      setPhase("error");
      setError(e instanceof Error ? e.message : "the wallet did not send the transaction");
      return;
    }

    setPhase("waiting");
    setNote(`${label} sent. Waiting for the chain to record it…`);

    for (let i = 0; i < POLLS; i++) {
      if (await done().catch(() => false)) {
        setPhase("ok");
        setNote(`${label} confirmed on chain.`);
        router.refresh();
        return;
      }
      await new Promise((r) => setTimeout(r, POLL_MS));
    }

    const outcome = await txOutcome(hash);
    setPhase("error");
    setError(
      outcome.error
        ? `${label} rejected on chain: ${outcome.error}`
        : `${label} was sent, but the realm has not recorded it. Check the pool before retrying, because the transaction may still land.`,
    );
    router.refresh();
  }

  function usePastedSecret() {
    if (!addr) return;
    const hex = parseSecret(pasteValue);
    if (!hex) {
      setError(
        "That does not contain a 64 character secret. Paste the secret line from your download, or the whole file.",
      );
      return;
    }
    const saved = saveSecret(pool.id, addr, hex);
    setSecretHex(saved.hex);
    setPasting(false);
    setPasteValue("");
    setError(null);
    setNote("Secret loaded for this address. Reveal it when you are ready.");
  }

  /** The commitment is local, so a wrong secret is refused before it is sent. */
  async function reveal() {
    if (!addr || !secretHex) return;
    const stored = loadSecret(pool.id, addr);
    if (stored?.commit) {
      const digest = toHex(await sha256(fromHex(secretHex)));
      if (digest !== stored.commit) {
        setPhase("error");
        setNote(null);
        setError(
          "This secret does not match the commitment saved for this address. Revealing it would be rejected, so nothing was sent. Paste the secret from this entry's download.",
        );
        return;
      }
    }
    run(
      () => adapter.reveal(pool.id, fromHex(secretHex)),
      "Reveal",
      async () => {
        const p = await adapter.getPool(pool.id);
        return !!p?.entries.find((e) => e.addr === addr)?.revealed;
      },
    );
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
        {!addr && !preview && !pool.drawn ? (
          <button className="btn" disabled={busy} onClick={connect}>
            Connect wallet <span className="btn__arr" aria-hidden>→</span>
          </button>
        ) : null}

        {addr && status === "open" && !mine ? (
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              run(
                () => adapter.enter(pool.id),
                "Entry",
                async () => {
                  const p = await adapter.getPool(pool.id);
                  return !!p?.entries.find((e) => e.addr === addr);
                },
              )
            }
          >
            Enter this pool <span className="btn__arr" aria-hidden>→</span>
          </button>
        ) : null}

        {addr && status === "open" && mine && !mine.committed ? (
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              run(
                async () => {
                  // Reuse a stored secret if a previous commit was interrupted.
                  // Generating a new one on retry would orphan the old secret.
                  const existing = loadSecret(pool.id, addr);
                  const secret = existing ? fromHex(existing.hex) : randomSecret();
                  const commit = await sha256(secret);
                  const hex = toHex(secret);
                  saveSecret(pool.id, addr, hex, toHex(commit));
                  setSecretHex(hex);
                  return adapter.commit(pool.id, commit);
                },
                "Commitment",
                async () => {
                  const p = await adapter.getPool(pool.id);
                  return !!p?.entries.find((e) => e.addr === addr)?.committed;
                },
              )
            }
          >
            Commit a secret <span className="btn__arr" aria-hidden>→</span>
          </button>
        ) : null}

        {addr && status !== "open" && mine && !mine.revealed && secretHex ? (
          <button className="btn" disabled={busy} onClick={reveal}>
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
              run(
                () => adapter.draw(pool.id),
                "Draw",
                async () => {
                  const p = await adapter.getPool(pool.id);
                  return !!p?.drawn;
                },
              );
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
              onClick={() => downloadSecret(pool.id, addr, secretHex, pool.title)}
              style={{ background: "none", border: 0, borderBottom: "1px solid var(--rule)", cursor: "pointer", padding: 0, font: "inherit" }}
            >
              Download your secret
            </button>
            <button
              type="button"
              className="text-link"
              onClick={() => setPasting((v) => !v)}
              style={{ background: "none", border: 0, borderBottom: "1px solid var(--rule)", cursor: "pointer", padding: 0, font: "inherit", color: "var(--muted)" }}
            >
              Use a different secret
            </button>
          </>
        ) : null}
      </div>

      {mine && mine.committed && !mine.revealed && status !== "open" && (!secretHex || pasting) ? (
        <div style={{ marginTop: 18, borderTop: "1px solid var(--rule)", paddingTop: 16 }}>
          <div className="label" style={{ marginBottom: 8 }}>
            Paste a secret
          </div>
          <p style={{ fontSize: 12.5, lineHeight: 1.6, color: "var(--muted)", maxWidth: "58ch", marginBottom: 10 }}>
            Use the download made for this address. One browser can hold several
            accounts, and each entry has its own secret.
          </p>
          <textarea
            value={pasteValue}
            onChange={(e) => setPasteValue(e.target.value)}
            placeholder="64 hex characters, or the whole downloaded file"
            spellCheck={false}
            rows={2}
            style={{
              width: "100%",
              boxSizing: "border-box",
              fontFamily: "var(--mono)",
              fontSize: 12,
              lineHeight: 1.5,
              padding: "10px 12px",
              background: "var(--paper-2, var(--paper))",
              border: "1px solid var(--rule)",
              color: "var(--ink)",
              resize: "vertical",
            }}
          />
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
            <button
              className="btn btn--line"
              type="button"
              disabled={!pasteValue.trim()}
              onClick={usePastedSecret}
            >
              Use this secret
            </button>
            {secretHex ? (
              <button className="btn btn--line" type="button" onClick={() => setPasting(false)}>
                Keep the stored one
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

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
                run(
                  () => adapter.draw(pool.id),
                  "Draw",
                  async () => {
                    const p = await adapter.getPool(pool.id);
                    return !!p?.drawn;
                  },
                );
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
              the secret for this entry is not stored for this address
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
