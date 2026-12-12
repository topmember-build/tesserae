# Tesserae

**Provably fair selection for grants, juries, giveaways, and committee seats.**

Tesserae is a Gno.land realm and a Next.js client. A pool fixes its closing
height when it is created. Entrants join, commit to a secret, and reveal it
after the close. The winners are the lowest ranked addresses under a seed folded
from those reveals. The realm can re-run the draw on chain, and the client
re-runs it in the browser, so a losing entrant can check the result without
trusting the organiser or the app.

No admin key. No redraw. No operator discretion.

## Demo film

[A two minute demo](https://youtu.be/9yyj8jsYdjI) follows one pool from creation
to a verified draw on the Onyx testnet, including the browser proof and the
realm's own recompute. The scene list, sound design and recording notes are in
[`docs/DEMO.md`](docs/DEMO.md).

## Live deployment

Tesserae is deployed on the Onyx testnet.

| Item | Value |
|---|---|
| Network | Onyx, chain id `onyx-1` |
| Realm | [gno.land/r/g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf/tesserae/v0](https://latest.testnets.gno.land/r/g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf/tesserae/v0) |
| Package | [gno.land/p/g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf/tesserae/core/v0](https://latest.testnets.gno.land/p/g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf/tesserae/core/v0) |
| Web app | [tesserae-draw.vercel.app](https://tesserae-draw.vercel.app) |
| Proof from the film | [tesserae-draw.vercel.app/pool/2/proof](https://tesserae-draw.vercel.app/pool/2/proof) |
| Source | [github.com/topmember-build/tesserae](https://github.com/topmember-build/tesserae) |
| RPC | `https://rpc.latest.testnets.gno.land:443` |

The realm page is the primary interface. It is written to stand alone:
`Render()` prints the pools, the state of each round, the exact command for the
next step, and a proof page that recomputes the draw on chain.

Testnets rotate. If those links stop resolving, this repository and
[`docs/DEPLOY.md`](docs/DEPLOY.md) are the durable artifact.

If the read path is down, the app renders a fallback state captured at a named
height and says so in a banner, rather than showing invented data.

![The Tesserae realm index on Onyx, with one drawn pool](docs/evidence/realm-page.png)

*The live realm index. The first pool was drawn on chain, and its proof page
recomputes the result from the published seed.*

## The problem

Most selection processes are a trust problem disguised as a randomness problem.
A spreadsheet can be replaced after the fact. A "random" button can be pressed
again. A published seed proves nothing if the organiser could choose it after
seeing the entries.

Tesserae makes one narrow promise: a losing entrant can recompute the result
from public state and confirm that it is the only result those entries could
have produced.

That promise needs three properties:

1. **The number is fixed before the entrant sees the others.** A commitment
   published before the close does that.
2. **The organiser cannot reroll or edit.** The draw is a one-way state
   transition, and every input to it is already on chain.
3. **The result is reproducible.** The seed and the selection are pure
   functions of public data, published in a package anyone can import.

## How a round works

| Step | Call | Allowed when | What it stores |
|---|---|---|---|
| 1. Create | `Create(title, closesAt, maxWinners)` | any time | title, owner, closing height, slot count |
| 2. Enter | `Enter(id)` | before the close | one entry for the caller |
| 3. Commit | `Commit(id, commitment)` | before the close | `sha256(secret)`, 32 bytes |
| 4. Reveal | `Reveal(id, secret)` | after the close, before the draw | the secret, checked against the commitment |
| 5. Draw | `Draw(id)` | after the close, at least one reveal | the seed and the winner list |
| 6. Verify | `Verify(id)` or the proof page | after the draw | nothing; it recomputes |

The arithmetic is deliberately small enough to reimplement:

```
commitment  = sha256(secret)
seed        = sha256(secret_1 || secret_2 || ... || secret_n)
rank_i      = sha256(seed || address_i)
winners     = the k smallest rank_i
```

The secrets are concatenated in **entry order**, which is public and was fixed
before the close. The implementation never sorts the entry list and never
iterates a map, so there is only one possible seed for a given set of reveals.

The secret is 32 raw bytes. The chain stores and hashes the bytes; the web app
shows and accepts the 64 character hex encoding. That distinction matters: a
commitment is `sha256` of the raw file, not of the hex text.

## What the result proves

- **Before the close:** the entrant is bound to one secret. They cannot pick a
  different number after seeing everyone else's.
- **At the close:** `Enter` and `Commit` revert. The closing height was set at
  creation and no function can move it.
- **After the close:** `Reveal` checks `sha256(secret)` against the stored
  commitment. An entry that never reveals is excluded, because it cannot be
  proven.
- **At the draw:** the caller supplies no randomness. The seed comes only from
  the revealed secrets, so it does not matter who calls `Draw`.
- **After the draw:** `Drawn` is set once. A second `Draw` reverts. `Verify(id)`
  recomputes the same list from the same public inputs.

A proof page in the app performs the same recomputation independently and
compares the result with the published winners. The page computes its verdict
on the server, so the answer is visible to a reader with JavaScript disabled
and to a link preview.

## What it does not solve

A fairness product that hides its weaknesses is not a fairness product.

| Problem | Status |
|---|---|
| Organiser rerolls | Removed. `Draw` is one-way and entries are immutable after the close. |
| Organiser closes early | Removed. The closing height is fixed at creation and enforced by every mutator. |
| Entrant chooses after seeing others | Removed. The commitment is on chain before the close and is checked at reveal. |
| Last-revealer selective abort | **Still possible.** A final revealer can compute both outcomes, reveal or withhold, and take the better one if they act before anyone draws. Withholding excludes them and changes the seed. This is the main residual bias. |
| Draw timing selects the eligible set | **Still possible.** Anyone may draw once one reveal is on chain. A draw called before the others reveal excludes them permanently, so the eligible set is whatever had revealed at that block. The app now warns and names how many entries a draw would exclude, but the chain does not prevent it. A fixed reveal window is the fix and belongs in the next version. |
| Sybil entries | Not solved. One address is one entry, but testnet addresses are free. An eligibility proof or an allowlist belongs in a fork. |
| Collusion | Not solved. Commit and reveal prevent a late choice, not an agreement between entrants. |
| Privacy | Not provided. Entries and revealed secrets are public. Use a high-entropy secret generated by the app, not a password. |
| Chain or wallet failure | Not removed. The realm is only as available as the network. The published state remains checkable once it exists. |

The last-revealer attack is a real limitation of a reveal-based seed with no
external beacon. A later version should mix in a future block hash or an
external randomness beacon, and it should fix a reveal window so the draw cannot
be called until every committed entrant has had a fixed chance to reveal. That
work is listed in [Status and next steps](#status-and-next-steps), not claimed
here.

## System design

```
Next.js app ─── qeval (reads) ─────────────┐
     │                                     │
     └── Adena vm/m_call (writes) ─────┐   │
                                       ▼   ▼
                              r/tesserae/v0
                        pools, entries, draw state
                                       │ imports
                                       ▼
                          p/tesserae/core/v0
                     SeedFrom, Rank, Select, Verify
                                       ▲
                                       │ Render()
                                   gnoweb
```

| Component | Responsibility |
|---|---|
| `p/tesserae/core` | Stateless package. Owns the commitment hash, the seed fold, the rank function, the selection, and the verification. No chain access. |
| `r/tesserae` | Stateful realm. Stores pools and entries, enforces the height guards, publishes JSON reads, and renders the gnoweb pages. |
| `app` | Next.js client. Reads with raw `abci_query` and `vm/qeval`; writes with Adena `vm/m_call`. Reimplements the draw in the browser for an independent proof. |
| `Render()` | The judged interface. Markdown pages for the pool list, a pool, and its proof, with the exact next command on each page. |

The package and realm split is deliberate. In Gno only realms persist state, so
the fairness logic can live in a pure package that another realm can import.
The realm holds data and orchestration, and the part that decides a winner has
no access to mutable state or to the caller.

The realm is deployed with `private = true`. That does not hide the source. It
prevents the realm from being imported by another package and allows the owner
to replace it at the same path while iterating. The `core` package is public and
importable, because that is the part another project would reuse.

## Why Gno

- The closing clock is chain height, not a server timestamp. Every client reads
  the same number, and no operator can move it.
- Pools, commitments, and results are public state. A proof does not depend on
  an API that can be turned off or rewritten.
- Realms and packages are separate by construction. The fairness rules live in a
  pure package; the realm stores data and enforces the guards.
- `Render()` makes the same state readable as a gnoweb page, so the source of
  truth is also an interface. The web app is a convenience, not the authority.

## Realm interface

Mutating functions take the realm token first, as Gno requires. Clients call
them without that argument.

| Function | Arguments | Rules |
|---|---|---|
| `Create` | `title string`, `closesAt int64`, `maxWinners int` | Title must be non-empty. `closesAt` must be greater than the current height. At least one winner. Returns the new pool id. |
| `Enter` | `id int` | Before the close only. One entry per address. Reverts after the draw. |
| `Commit` | `id int`, `commit string` | Before the close only. The string must be exactly 64 hex characters. One commitment per entry. The caller must have entered. |
| `Reveal` | `id int`, `reveal string` | After the close and before the draw. 64 hex characters. `sha256(reveal)` must equal the commitment. One reveal per entry. |
| `Draw` | `id int` | After the close. At least one revealed entry. Sets the seed and the winners once. |
| `Verify` | `id int` | Read only. Returns true only for a drawn pool whose published winners match a fresh recomputation. |

Reads used by clients and by gnoweb:

| Function | Returns |
|---|---|
| `Count()` | Number of pools. |
| `Pools()` | Every pool, as Gno values. |
| `Pool(id)` | One pool, or nil. |
| `JSON(id)` | One pool as a JSON string, or `{"error":"no such pool"}`. |
| `JSONAll()` | Every pool as `{"pools":[...]}`. |
| `Render(path)` | The gnoweb page for the index, a pool, or a pool proof. |

Commits and reveals are strings rather than byte slices because wallets
disagree about byte encoding in a message call. A hex string has one encoding
everywhere, and the realm decodes it itself.

A create call from a terminal, using the realm path from your deployment:

```sh
gnokey maketx call \
  -pkgpath gno.land/r/<namespace>/tesserae/v0 \
  -func Create \
  -args "Tavern launch draw" -args 1717000 -args 3 \
  -gas-fee 1000000ugnot -gas-wanted 10000000 \
  -chainid onyx-1 -remote https://rpc.latest.testnets.gno.land:443 <key>
```

`Render()` prints the same command with the real pool id and closing height
filled in, so the next step does not have to be assembled by hand.

## Repository layout

```
gno.land/
  p/tesserae/core/
    core.gno            Hash32, CommitOf, SeedFrom, Rank, Select, Verify
    core_test.gno       fairness properties, tamper rejection, edge cases
    gnomod.toml         module gno.land/p/tesserae/core/v0
  r/tesserae/
    app.gno             state, mutators, reads, JSON, Render
    app_test.gno        mutator guards, hex codec, helper tests
    render_test.gno     gnoweb links and proof text
    gnomod.toml         module gno.land/r/tesserae/v0, private = true

app/
  app/                  routes: /, /new, /pool/[id], /pool/[id]/proof, /chain-check
  components/           the UI: ledger rows, proof panel, wallet actions, motion
  lib/rpc.ts            reads: abci_query -> vm/qeval, no SDK
  lib/wallet.ts         writes: Adena vm/m_call, one function per mutator
  lib/verify.ts         the draw, reimplemented for the browser
  lib/mock.ts           deterministic reference pools for offline work
  .env.example          mock and chain mode configuration

docs/
  DEPLOY.md             prerequisites, staging, deploy sequence, Vercel settings
  DEMO.md               the 120 second product film, scene by scene
  COMMUNITY-POOL.md     running a real multi-entry pool, with the guards
  SUBMISSION.md         links, evidence, and paste-ready submission fields
  evidence/             screenshots and captures of the live realm

scripts/
  stage-deploy.mjs      rewrites module paths for an address namespace
  check-live.mjs        checks the live realm, the proof and the app in one run
```

## Run it

Prerequisites:

- Go 1.25.x and a `gno` CLI that matches the network you target. The tests in
  this repository were run with gno master at
  `v0.0.0-20261204112643-4c8ca191a08e`.
- Node 20 or newer for the app.
- Adena, set to the same network as the app, for writes.

Run the Gno tests. `GNOROOT` must point at the gno source for your CLI; see
[`docs/DEPLOY.md`](docs/DEPLOY.md) if the CLI cannot find the standard library.

```sh
gno test ./gno.land/p/tesserae/core
gno test ./gno.land/r/tesserae
gno fmt -diff ./gno.land/p/tesserae/core ./gno.land/r/tesserae
```

Run the app against local reference data. This is the default and needs no
wallet or network:

```sh
cd app
npm install
npm run dev
```

Run it against the live realm. Copy the example environment file, then set the
five required values. `NEXT_PUBLIC_REPO_URL` is optional and only adds the
source link in the footer.

```sh
cd app
cp .env.example .env.local
```

On Windows, use `copy .env.example .env.local` in the same directory.

```ini
NEXT_PUBLIC_TESSERAE_MODE=chain
NEXT_PUBLIC_CHAIN_ID=onyx-1
NEXT_PUBLIC_RPC=https://rpc.latest.testnets.gno.land:443
NEXT_PUBLIC_REALM_PATH=gno.land/r/g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf/tesserae/v0
NEXT_PUBLIC_GNOWEB=https://latest.testnets.gno.land
NEXT_PUBLIC_REPO_URL=https://github.com/topmember-build/tesserae
```

Restart the dev server after changing `NEXT_PUBLIC_*` values. Then open
`/chain-check`: it prints the mode, the RPC, the realm path, the node's chain
id, the latest height, and the raw `JSONAll()` result.

## Deploy

The full sequence is in [`docs/DEPLOY.md`](docs/DEPLOY.md). The short version:

1. Stage the package and realm under your address namespace. The realm imports
   the package, so the package must be published first.
2. `gnokey maketx addpkg` for the package, then for the realm.
3. Set the Vercel variables above, with `NEXT_PUBLIC_TESSERAE_MODE=chain`.
4. Open `/chain-check` and the realm page before submitting either link.

`scripts/stage-deploy.mjs` performs the path rewrite in a copy:

```sh
node scripts/stage-deploy.mjs --address <your-g1-address>
```

It rewrites both module paths, the import, and `realmPath`, moves the packages
to matching directories, drops test files from the staged copy, and prints the
two exact `addpkg` commands. The source tree is not modified.

## Verification

The repository is checked at four levels: the pure logic, the stateful guards,
the live read path, and the deployed pages.

| Gate | Result |
|---|---|
| `gno test ./gno.land/p/tesserae/core` | 9 tests pass |
| `gno test ./gno.land/r/tesserae` | 10 tests pass |
| `gno fmt -diff` on both packages | no changes |
| `npx tsc --noEmit` in `app` | clean |
| `npm run build` in `app` | clean |
| Live `vm/qeval` against `onyx-1` | JSON and Render return data; the client unwraps the `("<value>" string)` envelope and normalizes ABCI errors |
| `node scripts/check-live.mjs` | 10 of 10 checks pass on 2026-12-12: chain id, realm page, realm proof, app home, create page, demo pool |
| Mock pool 0 | 5 published winners recomputed from 33 revealed entries of 47, exact match |

The tests include the mutator guards (wrong height, duplicate entry, duplicate
commit, commitment mismatch, second draw), the hex codec, the gnoweb link
format, and a tamper case where changing the seed changes the winner list.

They were run with Go 1.25.9 and gno master at
`v0.0.0-20261204112643-4c8ca191a08e`. Onyx currently runs `v1.8.1-rc.1`; the
three runtime surfaces this realm uses (`cur.Previous().Address()`, the builtin
`address`, and `chain/runtime.ChainHeight()`) are present in that tag.

The realm's deploy-time type check happens on the network binary, so `gno test`
is the local gate and the first `addpkg` is the second one.

## Design decisions

**Heights, not timestamps.** A block height is objective chain state. A server
clock is not. Every deadline in the realm is an `int64` height, and every guard
compares against `runtime.ChainHeight()`.

**Hex at the boundary, bytes in the logic.** The core package works on
`[32]byte`. The realm accepts 64 character hex strings and decodes them once.
That keeps wallet encoding out of the fairness code.

**Hand-built JSON.** The realm does not depend on an encoder it cannot audit.
`JSON(id)` and `JSONAll()` write the small object shape the client needs, and
the client parses it directly.

**A separate browser implementation.** `lib/verify.ts` reimplements the draw
instead of calling the realm for a verdict. Agreement between the two is the
point. If the browser code and the realm disagree, the proof page fails, which
is the correct outcome.

**Mock data generated by the same algorithm.** The default app mode is not
random placeholder data. Its drawn pools were produced with the realm's rules,
so the proof page verifies before a testnet exists and still verifies if one
disappears.

## Status and next steps

Tesserae was built for the Gnome Tavern hackathon on Gno.land. It is live on the
Onyx testnet and has not been audited. Pools are free to enter. There is no
money, no paid entry, and no gambling mechanic; anything with stakes belongs in
a fork with its own legal review.

Known gaps, in the order they matter:

1. Fix a reveal window in the realm, so a draw cannot be called until every
   committed entrant has had a fixed chance to reveal.
2. Close the last-revealer bias with a future block hash or an external beacon,
   or enforce a reveal deadline with a penalty.
3. Add an optional eligibility proof or allowlist for grant and jury rounds.
4. Publish a second client that reads the realm without the app, to keep the
   data format honest.
5. Add a long-running soak test with hundreds of entries and repeated draws.

## Glossary

| Term | Meaning |
|---|---|
| Realm | A Gno program that owns persistent state. `r/tesserae` is one. |
| Package | Stateless, importable Gno code. `p/tesserae/core` is one. |
| gnoweb | The Gno.land renderer that turns `Render()` markdown into a web page. |
| `vm/qeval` | A read-only JSON-RPC query that evaluates an expression against a realm. |
| Adena | A Gno wallet that signs `vm/m_call` transactions in the browser. |
| Block height | The chain's clock. Tesserae deadlines are heights, not timestamps. |

## Documentation

| File | Purpose |
|---|---|
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Prerequisites, staging, the two `addpkg` commands, Vercel settings, and the post-deploy checks. |
| [`docs/DEMO.md`](docs/DEMO.md) | The 120 second product film, what each scene shows, and the one beat that sells it. |
| [`docs/COMMUNITY-POOL.md`](docs/COMMUNITY-POOL.md) | Run a real multi-entry pool, with the steps and the guards. |
| [`docs/SUBMISSION.md`](docs/SUBMISSION.md) | Live links, deployment record, evidence list, and paste-ready submission fields. |
| [`docs/evidence/README.md`](docs/evidence/README.md) | What to capture from the live realm and why. |

## License

MIT. See [LICENSE](LICENSE).
