"use client";

/**
 * The entrant's side of commit/reveal.
 *
 * The secret must survive from commit until reveal, which may be days later on
 * a different page load. It lives in localStorage and can be downloaded as a
 * file, because "your browser forgot" must never be the reason someone cannot
 * prove their entry, and the chain cannot recover it for them.
 *
 * The storage key includes the address. One browser can hold several Adena
 * accounts, and a pool-only key means the last account to commit silently
 * overwrites every earlier secret. That is not hypothetical: it happened, and
 * the chain rejected the four reveals it produced.
 */

const PREFIX = "tesserae:secret:";

export function randomSecret(): Uint8Array {
  const s = new Uint8Array(32);
  crypto.getRandomValues(s);
  return s;
}

export async function sha256(bytes: Uint8Array): Promise<Uint8Array> {
  const buf = await crypto.subtle.digest("SHA-256", bytes as unknown as ArrayBuffer);
  return new Uint8Array(buf);
}

export function toHex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function fromHex(hex: string): Uint8Array {
  const h = stripHex(hex);
  if (h.length % 2 !== 0) throw new Error("odd-length hex");
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export interface StoredSecret {
  hex: string;
  savedAt: number;
  addr?: string;
  commit?: string;
}

function slot(poolId: number, addr: string): string {
  return `${PREFIX}${poolId}:${addr}`;
}

function valid(v: unknown): v is StoredSecret {
  const s = v as StoredSecret | null;
  return !!s && typeof s.hex === "string" && s.hex.length === 64 && /^[0-9a-f]+$/.test(s.hex);
}

export function loadSecret(poolId: number, addr: string | null): StoredSecret | null {
  if (!addr) return null;
  try {
    const raw = localStorage.getItem(slot(poolId, addr));
    if (!raw) return null;
    const v = JSON.parse(raw) as unknown;
    if (!valid(v)) return null;
    if (v.addr && v.addr !== addr) return null;
    return v;
  } catch {
    return null;
  }
}

export function saveSecret(
  poolId: number,
  addr: string,
  hex: string,
  commit?: string,
): StoredSecret {
  const v: StoredSecret = { hex: hex.toLowerCase(), savedAt: Date.now(), addr, commit };
  try {
    localStorage.setItem(slot(poolId, addr), JSON.stringify(v));
  } catch {
    // Private mode and full quotas both land here. The download is the backup.
  }
  return v;
}

/** Accept a raw 64 character secret or the body of a downloaded file. */
export function parseSecret(text: string): string | null {
  const fromFile = text.match(/secret:\s*([0-9a-fA-F]{64})/);
  if (fromFile) return fromFile[1].toLowerCase();
  const bare = stripHex(text);
  return /^[0-9a-f]{64}$/.test(bare) ? bare : null;
}

function stripHex(hex: string): string {
  return hex.trim().replace(/^0x/i, "").replace(/\s+/g, "").toLowerCase();
}

export function downloadSecret(
  poolId: number,
  addr: string | null,
  hex: string,
  title: string,
): void {
  const body = [
    "Tesserae secret. Keep this until you have revealed.",
    "",
    `pool:    ${poolId}`,
    `title:   ${title}`,
    `address: ${addr ?? "unknown"}`,
    `secret:  ${hex}`,
    "commit:  sha256(secret)",
    "",
    "Reveal it in the app after the pool closes. If you lose it you cannot",
    "prove your entry, and the chain cannot recover it.",
    "",
    "Reveal with the same wallet address that committed. The app stores one",
    "secret per address, so several accounts can share a browser.",
  ].join("\n");
  const blob = new Blob([body], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tesserae-pool-${poolId}-secret.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
