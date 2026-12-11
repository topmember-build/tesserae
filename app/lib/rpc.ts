/**
 * Reads from a gno node, with no SDK.
 *
 * Gno's JSON-RPC exposes `abci_query` with path `vm/qeval`, exactly what gnoweb
 * uses to render a realm. The value comes back base64 of a Go-quoted string, so
 * it is unwrapped in one function (`unwrap`) and never anywhere else.
 *
 * Writes are not here: they need a signing wallet, and that is lib/wallet.ts.
 */

const DEFAULT_TIMEOUT = 12_000;
const ATTEMPTS = 3;
const RETRY_MS = 400;

// After a node fails every attempt, stop paying the full timeout on each
// request for a short while. The pages already have a snapshot fallback.
let downUntil = 0;

export class RpcError extends Error {
  constructor(
    message: string,
    readonly raw?: unknown,
  ) {
    super(message);
    this.name = "RpcError";
  }
}

export function rpcUrl(): string | null {
  return process.env.NEXT_PUBLIC_RPC?.trim() || null;
}

export function realmPath(): string | null {
  return process.env.NEXT_PUBLIC_REALM_PATH?.trim() || null;
}

async function post(
  method: string,
  params: unknown,
  opts: { attempts?: number; timeout?: number } = {},
): Promise<unknown> {
  const url = rpcUrl();
  if (!url) throw new RpcError("NEXT_PUBLIC_RPC is not set");
  if (Date.now() < downUntil) throw new RpcError(`${method}: node is not answering`);

  // A single slow or failed read used to blank the whole page. The node is
  // public and occasionally hiccups, so a transient failure is retried before
  // the reader is told the chain did not answer. Reads use a shorter budget:
  // a page render cannot wait on a dead node, it has to fall back.
  const attempts = opts.attempts ?? ATTEMPTS;
  const timeout = opts.timeout ?? DEFAULT_TIMEOUT;
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, {
        method: "POST",
        // The public node sits behind a load balancer that does not flush a
        // keep-alive JSON response to Node's fetch. Closing the connection per
        // read takes 0.3s where keep-alive waits until the socket times out.
        headers: { "content-type": "application/json", connection: "close" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        signal: ctrl.signal,
        cache: "no-store",
      });
      if (res.status >= 500) {
        lastError = new RpcError(`${method}: HTTP ${res.status}`, await res.text());
      } else if (!res.ok) {
        throw new RpcError(`${method}: HTTP ${res.status}`, await res.text());
      } else {
        return await res.json();
      }
    } catch (e) {
      if (e instanceof RpcError && !/HTTP 5\d\d/.test(e.message)) throw e;
      lastError = e;
    } finally {
      clearTimeout(timer);
    }
    if (attempt < attempts) {
      await new Promise((r) => setTimeout(r, RETRY_MS * attempt));
    }
  }

  downUntil = Date.now() + 20_000;
  throw lastError instanceof RpcError
    ? lastError
    : new RpcError(
        `${method}: ${lastError instanceof Error ? lastError.message : "request failed"}`,
      );
}

function b64decode(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * gnoweb returns a value with its type in parentheses:
 *
 *   ("{\"pools\":[]}" string)
 *   (true bool)
 *   (42 int)
 *
 * Older clients saw a bare Go-quoted string. Strip either envelope, then
 * unquote a string with JSON.parse, because Go's %q and JSON agree on every
 * escape a realm can emit here.
 */
export function unwrap(value: string): string {
  let v = value.trim();

  if (v.startsWith("(") && v.endsWith(")")) {
    const inner = v.slice(1, -1);
    const cut = inner.lastIndexOf(" ");
    if (cut > 0) {
      const type = inner.slice(cut + 1);
      if (/^[A-Za-z0-9_\[\]*]+$/.test(type)) v = inner.slice(0, cut).trim();
    }
  }

  if (v.startsWith('"')) {
    try {
      return JSON.parse(v) as string;
    } catch {
      return v;
    }
  }
  return v;
}

export interface QevalResult {
  ok: boolean;
  text: string;
  error?: string;
}

function errString(e: unknown): string {
  if (!e) return "";
  if (typeof e === "string") return e;
  if (typeof e === "object" && e !== null && "value" in e) {
    const value = (e as { value?: unknown }).value;
    if (typeof value === "string") return value;
  }
  return JSON.stringify(e);
}

/** Evaluate one expression, e.g. `JSONAll()` on the realm. */
export async function qeval(expr: string): Promise<QevalResult> {
  const pkg = realmPath();
  if (!pkg) return { ok: false, text: "", error: "NEXT_PUBLIC_REALM_PATH is not set" };

  const expression = `${pkg}.${expr}`;
  const data = btoa(expression);
  const res = (await post(
    "abci_query",
    { path: "vm/qeval", data },
    { attempts: 2, timeout: 5000 },
  )) as {
    result?: { response?: { ResponseBase?: { Error?: unknown; Log?: unknown; Data?: string } } };
    error?: { message?: string };
  };

  if (res.error?.message) return { ok: false, text: "", error: res.error.message };

  const r = res.result?.response;
  if (!r) return { ok: false, text: "", error: "empty RPC response" };

  // Older nodes put the error in ResponseBase.Error, newer ones in Log with
  // Data empty. Both are checked so a node upgrade cannot silently turn an
  // error into an empty success. Error can be a string or an ABCI typed
  // object, so it is normalized before it reaches a caller.
  const base = r.ResponseBase ?? {};
  const errText = errString(base.Error) || (base.Data ? "" : errString(base.Log));
  if (errText) return { ok: false, text: "", error: errText.trim() };

  if (!base.Data) return { ok: false, text: "", error: "query returned no data" };

  const raw = new TextDecoder().decode(b64decode(base.Data));
  return { ok: true, text: unwrap(raw) };
}

export interface TxOutcome {
  found: boolean;
  error?: string;
}

function hexToBase64(hex: string): string {
  const clean = hex.replace(/^0x/i, "");
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

/**
 * Read a mined transaction's own result.
 *
 * Gno includes a failed realm call in a block and still reports success at the
 * transaction level. The realm's error lives in the response data, so a wallet
 * receipt is not proof that the write happened. Only the state is.
 */
export async function txOutcome(hash: string | null): Promise<TxOutcome> {
  if (!hash) return { found: false };

  const candidates = [hash];
  if (/^(0x)?[0-9a-f]{64}$/i.test(hash)) candidates.push(hexToBase64(hash));

  for (const candidate of candidates) {
    try {
      const res = (await post("tx", { hash: candidate, prove: false })) as {
        result?: { tx_result?: { ResponseBase?: { Error?: unknown; Data?: string } } };
        error?: { message?: string };
      };
      if (res.error || !res.result?.tx_result) continue;
      const base = res.result.tx_result.ResponseBase ?? {};
      const raw = base.Data ? new TextDecoder().decode(b64decode(base.Data)) : "";
      const quoted = raw.match(/"((?:[^"\\]|\\.)*)"/);
      if (quoted) return { found: true, error: quoted[1].replace(/\\"/g, '"') };
      const err = errString(base.Error);
      return { found: true, error: err || undefined };
    } catch {
      // A node without a tx index cannot answer. Try the other hash form.
    }
  }
  return { found: false };
}

/** Latest block height. Deadlines are heights, so this is the clock. */
export async function blockHeight(): Promise<number> {
  const info = (await post("abci_info", {}, { attempts: 2, timeout: 5000 })) as {
    result?: { response?: { last_block_height?: string | number } };
  };
  const h = info.result?.response?.last_block_height;
  if (h !== undefined) return Number(h);

  const st = (await post("status", {}, { attempts: 2, timeout: 5000 })) as {
    result?: { sync_info?: { latest_block_height?: string } };
  };
  const h2 = st.result?.sync_info?.latest_block_height;
  if (h2 !== undefined) return Number(h2);

  throw new RpcError("could not read block height from node");
}

export interface NodeStatus {
  ok: boolean;
  height?: number;
  chainId?: string;
  error?: string;
}

/** One call for a diagnostics page: is the node up, and which chain is it? */
export async function nodeStatus(): Promise<NodeStatus> {
  try {
    const st = (await post("status", {}, { attempts: 2, timeout: 5000 })) as {
      result?: { node_info?: { network?: string }; sync_info?: { latest_block_height?: string } };
    };
    return {
      ok: true,
      height: Number(st.result?.sync_info?.latest_block_height ?? 0) || undefined,
      chainId: st.result?.node_info?.network,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "unreachable" };
  }
}
