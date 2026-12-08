// Stages the two Gno packages for deployment under an address namespace.
//
// On a shared network you publish under gno.land/{p,r}/<your-g1-address>/...,
// so the module paths, the realm's import and realmPath, and the directory the
// chain reads all have to agree. Getting that wrong is an "cannot resolve
// import" deploy failure. This script does the rename in a copy, drops the
// _test.gno files (the chain parses them but never runs them), and prints the
// two addpkg commands.
//
// Usage:
//   node scripts/stage-deploy.mjs --address g1... [--out .deploy]
//
// Then run the printed commands with gnokey. The staging directory is ignored
// by git; nothing in the source tree is modified.

import { cpSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

function usage(message) {
  if (message) console.error(`error: ${message}\n`);
  console.error("usage: node scripts/stage-deploy.mjs --address g1... [--out .deploy]");
  process.exit(1);
}

const args = process.argv.slice(2);
let address = "";
let out = ".deploy";

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === "--address" || arg === "-a") {
    address = args[i + 1] ?? "";
    i += 1;
  } else if (arg === "--out" || arg === "-o") {
    out = args[i + 1] ?? "";
    i += 1;
  } else if (arg === "--help" || arg === "-h") {
    usage();
  } else {
    usage(`unknown argument ${arg}`);
  }
}

if (!/^g1[0-9a-z]{20,60}$/.test(address)) {
  usage("--address must be a g1... address");
}
if (!out) usage("--out must not be empty");

const corePath = `gno.land/p/${address}/tesserae/core/v0`;
const realmPath = `gno.land/r/${address}/tesserae/v0`;

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync("gno.land", join(out, "gno.land"), { recursive: true });

function rewrite(file, pairs) {
  const before = readFileSync(file, "utf8");
  let after = before;
  for (const [from, to] of pairs) {
    after = typeof from === "string" ? after.split(from).join(to) : after.replace(from, to);
  }
  if (after === before) {
    throw new Error(`${file} did not contain the expected module path`);
  }
  writeFileSync(file, after);
}

rewrite(join(out, "gno.land/p/tesserae/core/gnomod.toml"), [
  [/^module\s*=\s*"gno\.land\/p\/tesserae\/core\/v0"/m, `module = "${corePath}"`],
]);
rewrite(join(out, "gno.land/r/tesserae/gnomod.toml"), [
  [/^module\s*=\s*"gno\.land\/r\/tesserae\/v0"/m, `module = "${realmPath}"`],
]);
rewrite(join(out, "gno.land/r/tesserae/app.gno"), [
  ["gno.land/p/tesserae/core/v0", corePath],
  ["gno.land/r/tesserae/v0", realmPath],
]);

// Move the packages to directories that match their module paths, so the
// staged tree can be tested with the same `gno test` command as the source.
const coreDir = join(out, "gno.land/p", address, "tesserae/core");
const realmDir = join(out, "gno.land/r", address, "tesserae");
mkdirSync(dirname(coreDir), { recursive: true });
mkdirSync(dirname(realmDir), { recursive: true });
renameSync(join(out, "gno.land/p/tesserae/core"), coreDir);
renameSync(join(out, "gno.land/r/tesserae"), realmDir);
rmSync(join(out, "gno.land/p/tesserae"), { recursive: true, force: true });
rmSync(join(out, "gno.land/r/tesserae"), { recursive: true, force: true });
cpSync("gnowork.toml", join(out, "gnowork.toml"));

// The chain accepts _test.gno files but never runs them, and older releases
// type-check them at AddPackage. Dropping them keeps a deploy independent of
// the node's test stdlib overlay.
function dropTests(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) dropTests(path);
    else if (name.endsWith("_test.gno")) rmSync(path);
  }
}
dropTests(join(out, "gno.land"));

console.log(`staged ${out}`);
console.log(`core  ${corePath}`);
console.log(`realm ${realmPath}`);
console.log("");
console.log("Run these with gnokey, entering the key password when prompted:");
console.log("");
console.log(`gnokey maketx addpkg \\`);
console.log(`  -pkgpath ${corePath} \\`);
console.log(`  -pkgdir ${coreDir} \\`);
console.log(`  -gas-fee 1000000ugnot -gas-wanted 10000000 \\`);
console.log(`  -chainid onyx-1 -remote https://rpc.latest.testnets.gno.land:443 <key>`);
console.log("");
console.log(`gnokey maketx addpkg \\`);
console.log(`  -pkgpath ${realmPath} \\`);
console.log(`  -pkgdir ${realmDir} \\`);
console.log(`  -gas-fee 1000000ugnot -gas-wanted 10000000 \\`);
console.log(`  -chainid onyx-1 -remote https://rpc.latest.testnets.gno.land:443 <key>`);
console.log("");
console.log(`Then open https://latest.testnets.gno.land/${realmPath.replace(/^gno\.land\//, "")}`);
