export type Address = string;

export interface Entry {
  addr: Address;
  committed: boolean;
  revealed: boolean;
}

/** Mirrors the JSON the realm returns from JSON(id) / JSONAll(). */
export interface Pool {
  id: number;
  title: string;
  owner: Address;
  closesAt: number;
  maxWinners: number;
  drawn: boolean;
  entries: Entry[];
  seed: string;
  winners: Address[];
}

export type PoolStatus = "open" | "closed" | "drawn";

export function statusOf(pool: Pool, height: number): PoolStatus {
  if (pool.drawn) return "drawn";
  return height >= pool.closesAt ? "closed" : "open";
}

export interface PoolSummary extends Pool {
  height: number;
}
