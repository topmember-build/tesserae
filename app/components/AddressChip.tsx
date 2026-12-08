"use client";

import { useState } from "react";
import { shortAddr } from "@/lib/format";

export function AddressChip({ addr, full = false }: { addr: string; full?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(addr);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard blocked; the address is still visible and selectable */
    }
  }

  return (
    <button
      type="button"
      className="addr"
      onClick={copy}
      aria-label={`Copy address ${addr}`}
      title={addr}
    >
      {full ? addr : shortAddr(addr)}
      {copied ? <span className="addr__copied">copied</span> : null}
    </button>
  );
}
