export function shortAddr(a: string): string {
  if (a.length <= 14) return a;
  return `${a.slice(0, 9)}…${a.slice(-4)}`;
}

export function shortHex(h: string, n = 10): string {
  if (h.length <= n * 2) return h;
  return `${h.slice(0, n)}…${h.slice(-6)}`;
}

export function fmtInt(n: number): string {
  return n.toLocaleString("en-US");
}

/** Height deltas, stated in blocks. Gno block time is not a promise. */
export function blocksUntil(target: number, height: number): string {
  const d = target - height;
  if (d <= 0) return "closed";
  return `${fmtInt(d)} block${d === 1 ? "" : "s"}`;
}
