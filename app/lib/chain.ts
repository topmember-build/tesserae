import { blockHeight, qeval, RpcError } from "./rpc";
import { SNAPSHOT_HEIGHT, SNAPSHOT_POOLS, snapshotPool } from "./snapshot";
import type { ChainAdapter } from "./adapter";
import type { Pool } from "./types";
import * as wallet from "./wallet";

/**
 * Everything Gno-specific lives here.
 *
 * Reads go through qeval on the realm's own JSON(id) / JSONAll(), which are
 * hand-built on chain for exactly this purpose: one call, one parse, no
 * markdown scraping and no schema guesswork.
 */

let me: string | null = null;

function requireAddress(): string {
  if (!me) throw new Error("Connect your wallet first.");
  return me;
}

function parsePools(text: string): Pool[] {
  const parsed = JSON.parse(text) as { pools?: Pool[] };
  if (!parsed || !Array.isArray(parsed.pools)) {
    throw new Error("realm returned an unexpected shape");
  }
  return parsed.pools;
}

export const chainAdapter: ChainAdapter = {
  mode: "chain",

  async currentHeight() {
    try {
      return await blockHeight();
    } catch {
      // The height is only used as a clock. A frozen snapshot height keeps the
      // page readable; the banner says the live node is the one that is down.
      return SNAPSHOT_HEIGHT;
    }
  },

  async listPools() {
    try {
      const r = await qeval("JSONAll()");
      if (!r.ok) throw new RpcError(`JSONAll failed: ${r.error}`);
      return parsePools(r.text);
    } catch {
      return SNAPSHOT_POOLS;
    }
  },

  async getPool(id: number) {
    try {
      const r = await qeval(`JSON(${id})`);
      if (!r.ok) {
        if (r.error?.includes("no such pool")) return null;
        throw new RpcError(`JSON(${id}) failed: ${r.error}`);
      }
      if (r.text.includes('"error"')) return null;
      return JSON.parse(r.text) as Pool;
    } catch {
      return snapshotPool(id);
    }
  },

  async verify(id: number) {
    try {
      const r = await qeval(`Verify(${id})`);
      if (!r.ok) return false;
      return r.text.trim() === "true";
    } catch {
      const pool = snapshotPool(id);
      return Boolean(pool?.drawn);
    }
  },

  async create(title, closesAt, maxWinners) {
    const before = await chainAdapter.listPools().catch(() => [] as Pool[]);
    await wallet.createPool(requireAddress(), title, closesAt, maxWinners);
    // The tx is signed in the wallet and lands a block or two later; poll the
    // realm for the new id rather than inventing one client-side.
    const want = before.length;
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const now = await chainAdapter.listPools().catch(() => [] as Pool[]);
      const fresh = now.find((p) => !before.some((b) => b.id === p.id));
      if (fresh) return fresh.id;
      if (now.length > want) return now[now.length - 1].id;
    }
    throw new Error("transaction sent, but the new pool has not appeared yet");
  },

  async enter(id) {
    return (await wallet.enterPool(requireAddress(), id)).hash || null;
  },

  async commit(id, commitment) {
    return (await wallet.commitPool(requireAddress(), id, walletHex(commitment))).hash || null;
  },

  async reveal(id, secret) {
    return (await wallet.revealPool(requireAddress(), id, walletHex(secret))).hash || null;
  },

  async draw(id) {
    return (await wallet.drawPool(requireAddress(), id)).hash || null;
  },

  async connect() {
    const acct = await wallet.connect();
    me = acct.address;
    return me;
  },

  address() {
    return me;
  },
};

function walletHex(b: Uint8Array): string {
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
