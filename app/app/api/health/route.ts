import { NextResponse } from "next/server";
import { rpcUrl } from "@/lib/rpc";

export const dynamic = "force-dynamic";

/**
 * One cheap liveness probe for the banner. It is not used to decide what to
 * render, only to tell the reader when the pages are showing the bundled
 * snapshot. The render path has its own timeout and fallback.
 */
export async function GET() {
  const url = rpcUrl();
  if (!url) {
    return NextResponse.json({ live: false, reason: "no rpc" });
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3500);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", connection: "close" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "abci_info", params: {} }),
      signal: ctrl.signal,
      cache: "no-store",
    });
    return NextResponse.json(
      { live: res.ok },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { live: false },
      { headers: { "cache-control": "no-store" } },
    );
  } finally {
    clearTimeout(timer);
  }
}
