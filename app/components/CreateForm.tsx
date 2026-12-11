"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adapter } from "@/lib/adapter";
import { fmtInt } from "@/lib/format";

export function CreateForm({ height }: { height: number }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [blocks, setBlocks] = useState("21600");
  const [winners, setWinners] = useState("3");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const blocksNum = Number(blocks);
  const winnersNum = Number(winners);
  const closesAt = height + (Number.isFinite(blocksNum) ? blocksNum : 0);
  const minutes = (blocksNum * 2.5) / 60;
  const span =
    !Number.isFinite(minutes) || minutes <= 0
      ? null
      : minutes < 1
        ? "under a minute"
        : minutes < 90
          ? `${Math.round(minutes)} minutes`
          : minutes < 36 * 60
            ? `${Math.round(minutes / 60)} hours`
            : `${Math.round(minutes / 1440)} days`;

  const valid =
    title.trim().length > 0 &&
    Number.isInteger(blocksNum) &&
    blocksNum > 0 &&
    Number.isInteger(winnersNum) &&
    winnersNum >= 1 &&
    winnersNum <= 100;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      await adapter.connect();
      const id = await adapter.create(title.trim(), closesAt, winnersNum);
      router.push(`/pool/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "could not create the pool");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label className="field">
        <span className="field__label">What is being drawn</span>
        <input
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Tavern December giveaway"
          maxLength={120}
        />
        <span className="hint" style={{ display: "block" }}>
          The pool heading. This is the only text attached to a pool, and there is
          no function to change it later.
        </span>
      </label>

      <div className="field">
        <div className="field__label">Closing height</div>
        <div style={{ display: "flex", gap: 16, alignItems: "baseline", flexWrap: "wrap" }}>
          <input
            className="input input--mono"
            value={blocks}
            onChange={(e) => setBlocks(e.target.value.replace(/[^0-9]/g, ""))}
            inputMode="numeric"
            style={{ width: 130 }}
            aria-label="Blocks from now"
          />
          <span style={{ fontSize: 13, color: "var(--muted)" }}>blocks from now</span>
          <span className="mono" style={{ fontSize: 12, color: "var(--ink-2)" }}>
            = height {fmtInt(closesAt)}
          </span>
        </div>
        <span className="hint" style={{ display: "block" }}>
          A height, not a date: the chain cannot lie about it and no admin can move
          it afterwards.{span ? ` That is ${span} from now at the current testnet block time.` : ""}{" "}
          A few hundred blocks is a quick round.
        </span>
      </div>

      <div className="field">
        <div className="field__label">Slots</div>
        <input
          className="input input--mono"
          value={winners}
          onChange={(e) => setWinners(e.target.value.replace(/[^0-9]/g, ""))}
          inputMode="numeric"
          style={{ width: 100 }}
          aria-label="Number of slots"
        />
        <span className="hint" style={{ display: "block" }}>
          How many addresses are selected, in rank order.
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap", marginTop: 34 }}>
        <button className="btn" type="submit" disabled={!valid || busy}>
          {busy ? "Waiting for the wallet…" : "Create pool"}
          {!busy ? <span className="btn__arr" aria-hidden>→</span> : null}
        </button>
        <span style={{ fontSize: 12.5, color: "var(--muted)" }}>
          {adapter.mode === "mock"
            ? "Preview data: creating is enabled on chain only."
            : "Signs one transaction in your wallet."}
        </span>
      </div>

      {error ? (
        <div className="verdict verdict--bad" style={{ marginTop: 24, padding: "14px 16px" }}>
          <p className="mono" style={{ fontSize: 11.5, whiteSpace: "pre-wrap", color: "var(--bad)" }}>
            {error}
          </p>
        </div>
      ) : null}
    </form>
  );
}
