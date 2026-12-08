/**
 * The same algorithm the realm runs, in the browser.
 *
 * The point of this file: a judge should be able to press "recompute" and get
 * the published winners without trusting our server or our page. So this stays
 * dependency-free and mirrors p/tesserae/core/v0 exactly.
 *
 * Scope, stated honestly: this recomputes seed -> winners. The seed is derived
 * on chain from the reveals (seed = sha256(reveal_1 .. reveal_n)); the realm's
 * Verify() checks that half too. This side checks the half a reader can check
 * with only public data.
 */

const encoder = new TextEncoder();

export function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) throw new Error("odd-length hex");
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += b.toString(16).padStart(2, "0");
  return s;
}

async function sha256(bytes: Uint8Array): Promise<Uint8Array> {
  const buf = await crypto.subtle.digest("SHA-256", bytes as unknown as ArrayBuffer);
  return new Uint8Array(buf);
}

function concat(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

function compare(a: Uint8Array, b: Uint8Array): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return a.length - b.length;
}

async function rank(seed: Uint8Array, address: string): Promise<Uint8Array> {
  return sha256(concat(seed, encoder.encode(address)));
}

/** Deterministic selection: the k lowest-ranked addresses, in rank order. */
export async function select(
  seedHex: string,
  addrs: string[],
  k: number,
): Promise<string[]> {
  if (k <= 0 || addrs.length === 0) return [];
  const seed = hexToBytes(seedHex);
  const ranked = await Promise.all(
    addrs.map(async (a) => ({ a, r: await rank(seed, a) })),
  );
  ranked.sort((x, y) => compare(x.r, y.r));
  return ranked.slice(0, Math.min(k, ranked.length)).map((x) => x.a);
}

export interface VerifyResult {
  ok: boolean;
  computed: string[];
  published: string[];
}

/** Recompute a drawn pool from its published seed and eligible entries. */
export async function verifyPool(pool: {
  seed: string;
  winners: string[];
  maxWinners: number;
  entries: { addr: string; revealed: boolean }[];
}): Promise<VerifyResult> {
  const eligible = pool.entries.filter((e) => e.revealed).map((e) => e.addr);
  const computed = pool.seed ? await select(pool.seed, eligible, pool.maxWinners) : [];
  const published = pool.winners;
  const ok =
    computed.length === published.length &&
    computed.every((w, i) => w === published[i]);
  return { ok, computed, published };
}
