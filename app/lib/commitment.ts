"use client";

/**
 * The entrant's side of commit/reveal.
 *
 * The secret must survive from commit until reveal, which may be days later on
 * a different page load. It lives in localStorage and can be downloaded as a
 * file, because "your browser forgot" must never be the reason someone cannot
 * prove their entry, and the chain cannot recover it for them.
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
  const h = hex.trim().replace(/^0x/, "");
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
}

export function loadSecret(poolId: number): StoredSecret | null {
  try {
    const raw = localStorage.getItem(PREFIX + poolId);
    if (!raw) return null;
    const v = JSON.parse(raw) as StoredSecret;
    if (!v.hex || v.hex.length !== 64) return null;
    return v;
  } catch {
    return null;
  }
}

export function saveSecret(poolId: number, hex: string): void {
  localStorage.setItem(
    PREFIX + poolId,
    JSON.stringify({ hex, savedAt: Date.now() } satisfies StoredSecret),
  );
}

export function downloadSecret(poolId: number, hex: string, title: string): void {
  const body = [
    "Tesserae secret. Keep this until you have revealed.",
    "",
    `pool:   ${poolId}`,
    `title:  ${title}`,
    `secret: ${hex}`,
    `commit: sha256(secret)`,
    "",
    "Reveal it in the app after the pool closes. If you lose it you cannot",
    "prove your entry, and the chain cannot recover it.",
  ].join("\n");
  const blob = new Blob([body], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tesserae-pool-${poolId}-secret.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
