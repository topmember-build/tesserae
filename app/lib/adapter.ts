import type { Pool } from "./types";
import { mockAdapter } from "./mock";
import { chainAdapter } from "./chain";

export interface ChainAdapter {
  readonly mode: "mock" | "chain";

  /** Current block height. Deadlines are heights, not wall-clock time. */
  currentHeight(): Promise<number>;

  listPools(): Promise<Pool[]>;
  getPool(id: number): Promise<Pool | null>;
  verify(id: number): Promise<boolean>;

  create(title: string, closesAt: number, maxWinners: number): Promise<number>;
  enter(id: number): Promise<string | null>;
  commit(id: number, commitment: Uint8Array): Promise<string | null>;
  reveal(id: number, secret: Uint8Array): Promise<string | null>;
  draw(id: number): Promise<string | null>;

  connect(): Promise<string>;
  address(): string | null;
}

export const adapter: ChainAdapter =
  process.env.NEXT_PUBLIC_TESSERAE_MODE === "chain" ? chainAdapter : mockAdapter;

export function realmUrl(): string | null {
  const path = process.env.NEXT_PUBLIC_REALM_PATH?.trim();
  if (!path) return null;

  // Prefer an explicit gnoweb origin. The testnet's RPC host and its gnoweb
  // host do not follow one pattern (rpc.latest.testnets.gno.land serves
  // latest.testnets.gno.land), so guessing is only the fallback.
  const explicit = process.env.NEXT_PUBLIC_GNOWEB?.trim();
  let origin = explicit ? explicit.replace(/\/+$/, "") : "";

  if (!origin) {
    const rpc = process.env.NEXT_PUBLIC_RPC?.trim();
    if (!rpc) return null;
    const host = new URL(rpc).hostname;
    origin = `https://${host.startsWith("rpc.") ? host.slice(4) : host}`;
  }

  // gnoweb serves a realm at /r/... and a package at /p/..., while the realm
  // path used for qeval starts with gno.land/. That prefix is dropped here, or
  // the footer links to /gno.land/r/... and 404s.
  const clean = path.replace(/^\//, "").replace(/^gno\.land\//, "");
  return `${origin}/${clean}`;
}
