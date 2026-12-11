// Checks that the judged links still point at a live, drawn pool.
// Run: node scripts/check-live.mjs
const REALM =
  "https://latest.testnets.gno.land/r/g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf/tesserae/v0";
const PROOF = REALM + ":pool/2/proof";
const APP = "https://tesserae-draw.vercel.app";
const CREATE = APP + "/new";
const POOL = APP + "/pool/2";
const RPC = "https://rpc.latest.testnets.gno.land/status";

const checks = [];
function record(name, ok, detail) {
  checks.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `: ${detail}` : ""}`);
}

// The public node and the app both hiccup. A 502 or a cold start is not a
// failed submission, so each URL gets three tries and a generous timeout.
async function get(url, timeout = 60000, attempts = 3) {
  let last;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), timeout);
    try {
      const r = await fetch(url, { signal: c.signal, redirect: "follow" });
      const text = await r.text();
      if (r.status < 500) return { status: r.status, text };
      last = new Error(`HTTP ${r.status}`);
    } catch (err) {
      last = err;
    } finally {
      clearTimeout(t);
    }
    if (attempt < attempts) {
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw last;
}

try {
  const status = JSON.parse((await get(RPC)).text);
  const network = status?.result?.node_info?.network ?? "unknown";
  const height = status?.result?.sync_info?.latest_block_height ?? "unknown";
  record("chain id is onyx-1", network === "onyx-1", `${network}, height ${height}`);
} catch (err) {
  record("chain id is onyx-1", false, String(err));
}

try {
  const realm = await get(REALM);
  record("realm page loads", realm.status === 200, `HTTP ${realm.status}`);
  record(
    "realm still has the demo pool",
    realm.text.includes("Tavern December draw"),
    "drawn demo pool present",
  );
} catch (err) {
  record("realm page loads", false, String(err));
}

try {
  const proof = await get(PROOF);
  record("realm proof page loads", proof.status === 200, `HTTP ${proof.status}`);
  record(
    "realm proof recomputes",
    proof.text.includes("It matches"),
    "verification verdict present",
  );
} catch (err) {
  record("realm proof page loads", false, String(err));
}

try {
  const app = await get(APP);
  record("app home loads", app.status === 200, `HTTP ${app.status}`);
} catch (err) {
  record("app home loads", false, String(err));
}

try {
  const create = await get(CREATE);
  record("create page loads", create.status === 200, `HTTP ${create.status}`);
  record("create page names slots", create.text.includes("Slots"), "");
} catch (err) {
  record("create page loads", false, String(err));
}

try {
  const drawn = (text) =>
    text.includes("Settled") && text.includes("Selected, in rank order");
  let pool = await get(POOL);
  // A single failed chain read renders an error panel with a 200. Refetch
  // once before calling the judged page broken.
  if (!drawn(pool.text)) {
    await new Promise((r) => setTimeout(r, 1200));
    pool = await get(POOL);
  }
  record("app pool page loads", pool.status === 200, `HTTP ${pool.status}`);
  record("app pool shows a drawn result", drawn(pool.text), "");
} catch (err) {
  record("app pool page loads", false, String(err));
}

const failed = checks.filter((c) => !c.ok);
console.log(
  `\n${checks.length - failed.length}/${checks.length} checks passed${
    failed.length ? `, ${failed.length} failed` : ""
  }`,
);
if (failed.length) {
  console.log("\nIf the chain id changed, the testnet rotated. Redeploy with docs/DEPLOY.md,");
  console.log("then recreate and draw a pool before re-recording scenes 4 to 6.");
  process.exitCode = 1;
}
