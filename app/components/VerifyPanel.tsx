"use client";

import { useEffect, useMemo, useState } from "react";
import { shortAddr } from "@/lib/format";
import { verifyPool, type VerifyResult } from "@/lib/verify";

interface Eligible {
  addr: string;
  revealed: boolean;
}

/**
 * The page a loser opens.
 *
 * Everything below is computed in the reader's own browser from public data, so
 * "trust us" never enters the picture. The seed is editable on purpose: change
 * one character and the winner list changes, which is the entire proof in one
 * gesture.
 */
export function VerifyPanel({
  seed,
  winners,
  maxWinners,
  entries,
  initial,
}: {
  seed: string;
  winners: string[];
  maxWinners: number;
  entries: Eligible[];
  initial: VerifyResult;
}) {
  const [draft, setDraft] = useState(seed);
  const [result, setResult] = useState<VerifyResult | null>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const eligible = useMemo(
    () => entries.filter((e) => e.revealed).map((e) => e.addr),
    [entries],
  );

  useEffect(() => {
    /* The server already answered this exact seed; only edits need work. */
    if (draft.trim().toLowerCase() === seed.toLowerCase()) {
      setResult(initial);
      setError(null);
      setPending(false);
      return;
    }

    let alive = true;
    setPending(true);
    setError(null);
    verifyPool({ seed: draft.trim(), winners, maxWinners, entries })
      .then((r) => {
        if (!alive) return;
        setResult(r);
        setPending(false);
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setResult(null);
        setError(e instanceof Error ? e.message : "could not recompute");
        setPending(false);
      });
    return () => {
      alive = false;
    };
  }, [draft, seed, initial, winners, maxWinners, entries]);

  const tampered = draft.trim().toLowerCase() !== seed.toLowerCase();
  const ok = result?.ok ?? false;
  const state = pending ? "pending" : tampered ? "tampered" : ok ? "ok" : "bad";

  return (
    <>
      <div
        className={`verdict ${state === "ok" ? "verdict--ok" : state === "bad" || state === "tampered" ? "verdict--bad" : ""}`}
        style={{ marginBottom: 26, opacity: pending ? 0.55 : 1 }}
      >
        <div className="verdict__head">
          Recomputed in this browser · {eligible.length}{" "}
          {eligible.length === 1 ? "rank" : "ranks"}
        </div>
        <p className="verdict__body">
          {pending
            ? "Hashing…"
            : tampered
              ? ok
                ? "Seed edited, and the same ranks still came out. Improbable, and checkable."
                : "Seed edited. Different seed, different winners, visibly."
              : ok
                ? "Matches the published draw."
                : "Does not match the published draw."}
        </p>
        {!pending && !tampered && ok ? (
          <p style={{ fontSize: 13.5, color: "var(--ink-2)", maxWidth: "58ch" }}>
            Verified with only the seed and the list of revealed entries. No
            request to our server decided this.
          </p>
        ) : null}
      </div>

      <div className="panel" style={{ marginBottom: 26 }}>
        <div className="panel__head">
          <span className="label">Seed · editable on purpose</span>
          <button
            type="button"
            className="text-link"
            onClick={() => setDraft(seed)}
            style={{ background: "none", border: 0, borderBottom: "1px solid var(--rule)", cursor: "pointer", padding: 0, font: "inherit", fontSize: 12.5 }}
          >
            Reset
          </button>
        </div>
        <textarea
          className="mono"
          spellCheck={false}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={2}
          style={{
            width: "100%",
            resize: "vertical",
            background: "var(--paper)",
            color: "var(--ink-2)",
            border: "1px solid var(--rule-2)",
            padding: "12px 14px",
            fontSize: 11.5,
            lineHeight: 1.7,
            wordBreak: "break-all",
          }}
        />
        <p className="hint">
          Seed is <span className="mono">sha256(reveal₁ ▸ reveal₂ ▸ …)</span> in
          entry order, folded on chain. Each rank is{" "}
          <span className="mono">sha256(seed ▸ address)</span>; the lowest ranks win.
        </p>
      </div>

      <div className="panel panel--plain" style={{ borderColor: "var(--rule)" }}>
        <div className="panel__head">
          <span className="label">Selection, in rank order</span>
          <span className="mono muted" style={{ fontSize: 10.5 }}>
            {result ? `${result.computed.length} selected` : "…"}
          </span>
        </div>

        {(result?.computed ?? []).length === 0 ? (
          <div className="empty">Nothing to rank.</div>
        ) : (
          <div className="winners">
            {(result?.computed ?? []).map((a, i) => (
              <div className="winner" key={a} style={{ gridTemplateColumns: "34px minmax(0,1fr) auto" }}>
                <span className="winner__rank">{String(i + 1).padStart(2, "0")}</span>
                <span className="mono" style={{ fontSize: 12.5 }}>{shortAddr(a)}</span>
                <span className="tick" style={{ fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: "var(--mono)" }}>
                  selected
                </span>
              </div>
            ))}
            {result && result.computed.length < eligible.length ? (
              <div className="winner" style={{ gridTemplateColumns: "34px minmax(0,1fr) auto" }}>
                <span className="winner__rank">…</span>
                <span className="mono muted" style={{ fontSize: 12 }}>
                  {eligible.length - result.computed.length} more eligible, not selected
                </span>
                <span />
              </div>
            ) : null}
          </div>
        )}

        <p className="hint" style={{ marginTop: 16 }}>
          The realm re-runs the same function on chain in{" "}
          <span className="mono">Verify(id)</span>, so this page and gnoweb agree
          by construction rather than by convention.
        </p>
      </div>
    </>
  );
}
