# Tesserae

**Provably fair selection.** Entrants commit a secret before the pool closes, reveal it after, and anyone can recompute the draw. No admin key. No redraw. No trust.

> A *tessera* was the token Romans used for lots and jury allotment, and the word also means the small tiles that make one mosaic. A hundred entries, one provable picture.

**Live on Onyx testnet (`onyx-1`):**

- App: https://tesserae-kappa.vercel.app
- Source: https://github.com/topmember-build/tesserae
- Realm: https://latest.testnets.gno.land/r/g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf/tesserae/v0
- Package: https://latest.testnets.gno.land/p/g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf/tesserae/core/v0

Testnets rotate. If those links stop resolving, the source and the deploy
instructions in `docs/DEPLOY.md` are the durable artifact.

---

## The problem

Every giveaway, grant round, jury pick and “random” allocation has the same flaw: you have to trust the person running it. Even with a public spreadsheet, the organiser can reroll until they like the result, and nobody can prove otherwise.

Tesserae makes the draw checkable by the loser. That is the entire product.

## How a draw works

1. **Create** a pool with a title, a closing block height, and a number of winners.
2. **Enter:** one address, one entry.
3. **Commit:** each entrant publishes `sha256(secret)` before the pool closes. Their number is now fixed and hidden.
4. **Reveal:** after the close, each entrant publishes the secret. The chain checks it against the commitment.
5. **Draw:** the seed is folded from every reveal in entry order; each eligible address gets a rank; the lowest `k` ranks win.
6. **Verify:** `/pool/<id>/proof` re-runs the draw in your browser from public data, and `Verify(id)` re-runs it on chain. Both must agree, and they do by construction.

## Why this has to be on-chain

Remove the chain and the promise dies. A database is controlled by an operator; a fairness guarantee has to be independent of the party it is protecting you from. That is the definition of the problem. Here the entries, the commitments and the result are all public state, the draw is a pure function of that state, and `Verify()` is callable by anyone forever.

There is no admin function that can edit an entry, change the closing height, or draw twice.

## Architecture

```
┌──────────────────────────┐        ┌──────────────────────────────┐
│  Next.js app (Vercel)    │        │  gnoweb                      │
│  create · enter · reveal │        │  the judged, permanent page  │
│  live entries · proof    │        │  /, /pool/<id>, /pool/<id>/proof
└────────────┬─────────────┘        └──────────────┬───────────────┘
             │  qeval (reads) + Adena (writes)     │  Render()
             └──────────────┬───────────────────────┘
                            ▼
              ┌───────────────────────────────┐
              │  r/tesserae  (stateful realm) │
              │  pools · entries · draw       │
              └───────────────┬───────────────┘
                              │ imports
              ┌───────────────▼───────────────┐
              │  p/tesserae/core (stateless)  │
              │  SeedFrom · Select · Verify   │
              └───────────────────────────────┘
```

The split is deliberate: **packages hold no state in Gno**, so all the fairness logic lives in a pure, importable package, and the realm only stores data and orchestrates. Another realm can import `core` and get the same guarantees.

## Threat model

Written down, because a fairness product that hides its weaknesses is not one.

| Attack | Today | Roadmap |
|---|---|---|
| **Organiser rerolls** | Impossible: `Drawn` is one-way, `Draw` reverts after it is set, entries are immutable after close. | none |
| **Organiser closes early** | `Enter` reverts once height ≥ `ClosesAt`; the height is fixed at creation and cannot be edited. | none |
| **Entrant picks a number after seeing others** | Prevented: the commitment is on chain before the close, and `Reveal` must hash to it. | none |
| **Last-revealer selective abort** | A final revealer can compute both outcomes (reveal vs. withhold) and keep the better one. Withholding removes them, but reshuffles the seed. **This is the real residual attack.** | Mix a future block hash / external beacon into the seed once the runtime exposes one; or require a commit phase with a fixed reveal window and slashing. |
| **Sybil entries** | One address is one entry, but testnet addresses are free. | Eligibility proofs or an allowlist (`p/moul/addrset`). |
| **Unrevealed entrants** | Excluded from the draw entirely: an unrevealed entry cannot be proven, so it cannot win. | none |

We would rather ship a documented open problem than claim one we do not have.

## Repository layout

```
gno.land/
  p/tesserae/core/      stateless fairness logic + tests (no chain needed)  -> .../core/v0
  r/tesserae/           realm: state, mutators, Render(), JSON()           -> .../tesserae/v0
app/                    Next.js front end, deployed to Vercel
  lib/rpc.ts            reads: abci_query -> vm/qeval, no SDK
  lib/wallet.ts         writes: Adena vm/m_call, one function per mutator
  lib/verify.ts         the draw, re-implemented for the browser
  lib/mock.ts           reference data for building offline
docs/
  DEPLOY.md             the 3-hour gate, then the exact deploy sequence
  DEMO.md               the 2-minute shot list
  SUBMISSION.md         links and fallbacks, filled in as you go
```

The realm is deployed `private = true`: the creator can redeploy it at the same
path while iterating. The *package* is public and immutable, because that is
the part another project imports.

## The app

Two modes, chosen by `NEXT_PUBLIC_TESSERAE_MODE`:

- **`mock`** (default) renders the product against local reference data. Every
  drawn pool in it was generated with the realm's own algorithm, so the proof
  page verifies for real, which is useful before the realm exists and useful if a
  testnet dies the day judges look.
- **`chain`** reads the realm over JSON-RPC and writes through Adena. This is
  the mode that goes on Vercel, because a pool you create has to outlive the
  browser session.

Reads are plain `abci_query` + `vm/qeval` against the realm's `JSON(id)` /
`JSONAll()`. No client library, so a breaking release cannot break the app the
night before judging. `/chain-check` prints the env var, the realm path, the
node's chain id and the raw query result when something looks wrong.

## Run it

```sh
gno test ./gno.land/p/tesserae/core     # pure logic, no chain
gno test ./gno.land/r/tesserae          # helpers, hex, mutator guards, render links
gno fmt -diff ./gno.land/p/tesserae/core ./gno.land/r/tesserae
gnodev .                                # local gnoweb on :8888

cd app
npm install
npm run dev                             # mock mode, http://localhost:3000
```

`NEXT_PUBLIC_TESSERAE_MODE=chain` plus `NEXT_PUBLIC_CHAIN_ID`,
`NEXT_PUBLIC_RPC`, `NEXT_PUBLIC_REALM_PATH` and (for outbound links)
`NEXT_PUBLIC_GNOWEB` switches the app to the realm. See
[`app/.env.example`](app/.env.example).

### Verified

On 2026-12-08, with Go 1.25.9 and gno master at
`v0.0.0-20261204112643-4c8ca191a08e`:

- `gno test` on both packages: 19 tests pass, including the mutator guards,
  the hex codec, the render links and the tamper rejection.
- `gno fmt -diff` on both packages: no changes.
- `npx tsc --noEmit` and `npm run build` in `app`: clean.
- The read path was run against the live `onyx-1` node, not only a mock:
  `vm/qeval` returns `("<value>" string)` (and `(true bool)`), and
  `lib/rpc.ts` strips that envelope. A failing expression returns an ABCI
  typed error object, which the same module normalizes into a message.

The realm's deploy-time type check happens on the network's binary, so the
test suite is the local gate and the first `addpkg` is the second one.

## Deploy

See [docs/DEPLOY.md](docs/DEPLOY.md). The short version: the deployment link the judges click is the **testnet realm page**, not the Vercel app.

That page is written to stand alone. `Render()` prints the pool list, the state of each pool, the exact `gnokey` command for the next step, and a seed-based proof page that recomputes the draw on chain. A judge who never opens the app can run the whole flow from the link.

## Scope

Deliberately not in this build: money, gambling, or paid entry. Pools are free to enter, so the product is a fairness tool rather than a lottery. Anything with stakes belongs in a fork with its own legal review.
