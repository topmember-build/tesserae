# Deploying Tesserae

## Step 0: The gate (do this before anything else)

You are not fluent in Go. Neither is the compiler. Prove the toolchain works
before you write a feature:

```sh
git clone https://github.com/gnolang/getting-started.git
cd getting-started
make install              # needs Go, git, make; builds gno, gnokey, gnodev
export PATH="$HOME/.gno/bin:$PATH"
make dev                  # opens a local chain + gnoweb
```

Open http://localhost:8888 and confirm the demo realm renders and can be written to.

> **On Windows:** the released `gno`, `gnokey` and `gnodev` binaries are Linux
> and macOS only (checked against v1.8.1), but building the CLI from source
> works and is what this repo was tested with. Install Go 1.25.x, then:
>
> ```sh
> go install github.com/gnolang/gno/gnovm/cmd/gno@latest
> gno version
> ```
>
> Building `contribs/gnodev` from source also works if you want gnoweb
> locally. WSL2 needs virtualization enabled; native Windows does not.
> If `gno test` reports that it cannot find the standard library, point
> `GNOROOT` at the `github.com/gnolang/gno@...` directory under
> `go env GOMODCACHE`.

This repo targets the current Gno API, checked against the docs and source at
master: `cur.Previous().Address()` for the caller, the builtin `address` type,
`chain/runtime.ChainHeight()` for the clock, and `errors.New` for errors, since
`fmt` only works inside tests. If your toolchain predates that, those are the
names to fix, and they live in `caller()`, `height()`, and the error returns at
the top of `app.gno`.

> If the gate is not green in three hours, stop and say so. The plan is
> recoverable; a half-working realm on day 6 is not.

## Step 1: Name yourself

```sh
gnokey add tesserae      # or use an existing key
gnokey list              # note your g1... address
```

On testnet, realms and packages are published under **your address** as the
namespace. So before deploying, replace the `tesserae` namespace in four places:

| File | Change |
|---|---|
| `gno.land/p/tesserae/core/gnomod.toml` | `module = "gno.land/p/<your-address>/tesserae/core/v0"` |
| `gno.land/r/tesserae/gnomod.toml` | `module = "gno.land/r/<your-address>/tesserae/v0"` |
| `gno.land/r/tesserae/app.gno` | the import becomes `"gno.land/p/<your-address>/tesserae/core/v0"` |
| `gno.land/r/tesserae/app.gno` | `realmPath` becomes `"gno.land/r/<your-address>/tesserae/v0"` |

`realmPath` is not decoration: every command printed on the realm page is built
from it. Miss it and the page tells a judge to call a path you do not own.

Do the rename in a copy rather than by hand:

```sh
node scripts/stage-deploy.mjs --address <your-g1-address>
```

It rewrites both module paths, the import and `realmPath`, moves the packages
to matching directories, drops `_test.gno` files (the chain parses but never
runs them), and prints the two `addpkg` commands. The source tree is untouched;
the copy lands in `.deploy/`. The script needs Node 18 or newer and nothing
else.

If you skip the script, make the four edits in the table yourself and keep the
source tree as the thing you test.

If your toolchain wants a `gno = "0.9"` line in each `gnomod.toml`, let
`gno mod tidy` write it. Do not hand-guess the version.

Keep the `/v0`. It is Gno's convention for *initial, unaudited* code, and the
judges read it as a signal that you know the ecosystem. A public path takes one
`AddPackage` ever, so the package must be right the first time, and the realm
is `private = true` precisely so it does not have to be. That flag hides
nothing: the source is public on gnoweb, only importability changes.

Locally you can leave them as `tesserae`; `gnodev .` does not care. The rename
is only for the network, and forgetting it is the single most common
“cannot resolve import” failure.

## Step 2: Test

```sh
gno test ./gno.land/p/tesserae/core
gno test ./gno.land/r/tesserae
```

The package tests need no chain. The realm tests use the harness's
`testing.SetRealm` and `testing.SetHeight`, so they cover the caller, the clock,
and every mutator guard without a node. The render test checks that every
generated link uses gnoweb's `:` routing, because a `/pool/0` link is a 404
for each judge who clicks it. If either suite fails, fix it before deploying.

Both suites pass with Go 1.25.9 and gno master at pseudo-version
`v0.0.0-20261204112643-4c8ca191a08e` (2026-12-04), the same commit this file
was checked against. `gno fmt -diff ./gno.land/p/tesserae/core
./gno.land/r/tesserae` reports no changes.

## Step 3: Get the current network

Testnets are renamed and replaced every few weeks. Do not trust any chain ID
written in a README, including this one:

- Networks: https://docs.gno.land/resources/gnoland-networks
- Faucet: https://faucet.gno.land

At the time of writing the testnet is **onyx** (Test17). Its stable entry
points are:

| What | Value |
|---|---|
| Chain ID | `onyx-1` |
| RPC | `https://rpc.latest.testnets.gno.land:443` |
| gnoweb | `https://latest.testnets.gno.land` |
| Balance query | `gnokey query bank/balances/<your-g1-addr> -remote https://rpc.latest.testnets.gno.land:443` |

The `latest` host always points at the current testnet; the chain ID still
changes when the network is replaced, so read it from `/status`:

```sh
curl -s https://rpc.latest.testnets.gno.land/status
```

Onyx launched on mainnet's `v1.5.0` and is now on `v1.8.1-rc.1`. The three
API surfaces this repo depends on (`cur.Previous().Address()`, the builtin
`address` with `String()`, and `chain/runtime.ChainHeight()`) exist in that
tag's source. The test suite is run against master; if your `gno test` fails
on an older CLI, the fix is in `caller()`, `height()` or the error returns at
the top of `app.gno`.

## Step 4: Publish, package first

The realm imports the package, so the package must exist first. The printer at
the end of `stage-deploy.mjs` gives you both commands with the exact paths for
your address. They look like this, with `-pkgdir` pointing into `.deploy/`:

```sh
gnokey maketx addpkg \
  -pkgpath gno.land/p/<your-address>/tesserae/core/v0 \
  -pkgdir .deploy/gno.land/p/<your-address>/tesserae/core \
  -gas-fee 1000000ugnot -gas-wanted 10000000 \
  -chainid <chain-id> -remote <rpc> tesserae

gnokey maketx addpkg \
  -pkgpath gno.land/r/<your-address>/tesserae/v0 \
  -pkgdir .deploy/gno.land/r/<your-address>/tesserae \
  -gas-fee 1000000ugnot -gas-wanted 10000000 \
  -chainid <chain-id> -remote <rpc> tesserae
```

If you edited the source tree by hand instead, point `-pkgdir` at
`./gno.land/p/tesserae/core` and `./gno.land/r/tesserae`; the module paths in
those directories must match the `-pkgpath` strings exactly.

The staged tree is a real workspace, so you can prove the renamed import
resolves before spending gas:

```sh
cd .deploy
gno test ./gno.land/p/<your-address>/tesserae/core ./gno.land/r/<your-address>/tesserae
cd ..
```

`-broadcast` defaults to true, so these send. If a deploy stops with a storage
deposit error, re-run it with `-max-deposit 10000000ugnot` (or the figure
`-simulate only` prints). The deposit is locked, not spent.

Flag names drift between releases. If `--help` disagrees, follow `--help`, not
this file.

## Step 5: Record the link

Visit:

```text
https://latest.testnets.gno.land/r/<your-address>/tesserae/v0
```

This is **the** submission link. Save it in `docs/SUBMISSION.md` together with
the chain ID and the two package paths.

## Step 6: Insure against rot

1. Take a full-page screenshot of the working realm page.
2. Record a 20-second screen capture of it rendering.
3. Put both in the repo.

Judging runs December 18 to 21 and testnets can be replaced in that window. A dead
link is a disqualification, and a screenshot plus video is the cheapest
insurance you will ever buy.

## Step 7: The app on Vercel

> **Order matters.** Setting `appURL` in `app.gno` so the realm page links to
> Vercel requires a realm redeploy, and a redeploy wipes every pool. Deploy
> Vercel, set `appURL`, redeploy the realm, then create the pool you will show.
> If the pool already exists, leave `appURL` empty: the realm page is the judged
> link and stands alone.

Create the pool you will show after the realm is in its final state (see the
note above), so the judges land on something with entries rather than an empty
index.

Vercel → New Project → import the repo → **Root Directory: `app`**. Then set:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_TESSERAE_MODE` | `chain` |
| `NEXT_PUBLIC_CHAIN_ID` | the chain id from Step 3 |
| `NEXT_PUBLIC_RPC` | the testnet RPC endpoint |
| `NEXT_PUBLIC_REALM_PATH` | `gno.land/r/<your-address>/tesserae/v0` |
| `NEXT_PUBLIC_GNOWEB` | `https://latest.testnets.gno.land` |
| `NEXT_PUBLIC_REPO_URL` | your repository URL |

Redeploy once after setting them: `NEXT_PUBLIC_*` values are baked in at build
time, not read at runtime.

Then open `https://<your-app>.vercel.app/chain-check`. It prints the mode, the
RPC, the realm path, the node's chain id, the latest height and the raw
`JSONAll()` result. If the pool list is empty, that page says which of the three
failed. Fix it there, not by guessing at the app.

## Step 8: First real transaction

`Commit` and `Reveal` take a **64-character hex string**, not a byte array. That
is deliberate: wallets disagree on how `[]byte` is encoded in a message call, and
hex has exactly one encoding. The realm decodes it with `decodeHex32`.

So the first commit is also the test of the write path:

1. In Adena, switch the network to the testnet (`onyx-1`). A wallet pointed at
   mainnet signs for the wrong chain even though the page loads.
2. Connect Adena on the app, enter the pool.
3. Commit. Adena asks you to sign one `vm/m_call`.
4. The entry row should show `committed: yes` after a block or two.
5. Reload the page: the secret survives in `localStorage`, and the button says
   so. Download it as a file anyway; that is the only copy that cannot be lost
   with a browser profile.

If the signature succeeds but the entry does not change, the error text is in
the transaction result on gnoweb, and it will name the exact check that failed.
