// Checks that the judged links still point at a live, drawn pool.
// Run: node scripts/check-live.mjs
const REALM =
  "https://latest.testnets.gno.land/r/g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf/tesserae/v0";
const PROOF = REALM + ":pool/0/proof";
const APP = "https://tesserae-draw.vercel.app";
const CREATE = APP + "/new";
const POOL = APP + "/pool/0";
const RPC = "https://rpc.latest.testnets.gno.land/status";

const checks = [];
function record(name, ok, detail) {
  checks.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `: ${detail}` : ""}`);
}

async function get(url, timeout = 30000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), timeout);
  try {
    const r = await fetch(url, { signal: c.signal, redirect: "follow" });
    return { status: r.status, text: await r.text() };
  } finally {
    clearTimeout(t);
  }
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
    realm.text.includes("Tavern launch draw"),
    "first pool present",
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
  const pool = await get(POOL);
  record("app pool page loads", pool.status === 200, `HTTP ${pool.status}`);
  record(
    "app pool shows a drawn result",
    pool.text.includes("Settled") && pool.text.includes("Selected, in rank order"),
    "",
  );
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
