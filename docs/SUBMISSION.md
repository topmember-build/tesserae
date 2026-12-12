# Submission record: fill this in and keep it current

Judging runs December 18 to 21. A dead deployment link is a disqualification, so
this file is the single source of truth for the submission.

## Build status (2026-12-11)

| Gate | Result |
|---|---|
| `gno test ./gno.land/p/tesserae/core` | 9 tests pass |
| `gno test ./gno.land/r/tesserae` | 10 tests pass |
| `gno fmt -diff` on both packages | no changes |
| `npx tsc --noEmit`, `npm run build` | clean |
| Read path against `onyx-1` | `vm/qeval` envelope and ABCI error object handled |
| Testnet deployment | live at height 1714684 |
| First live draw | pool 0 drawn at height 1716998, `Verify(0)` returns true |
| Demo pools | pool 1 `Tarven Bounty`, 5 entries, 1 revealed; pool 2 `Tavern December draw`, 5 of 5 revealed, 3 slots |
| Demo draws | pool 1 closes at 1736209, 1 of 3 filled; pool 2 drawn at height 1774865, `Verify(2)` returns true |
| Demo film | 120s, 1920x1080, 30 fps, ten scenes, original soundtrack, voiceover, published 2026-12-12 at https://youtu.be/9yyj8jsYdjI |
| Read path outage | pages fall back to the chain state read on 2026-12-11 at height 1779273, with a banner naming the fallback |
| Live check on 2026-12-12 | `10/10 checks passed`, chain `onyx-1` at height 1800115 |

The Gno tests were run with Go 1.25.9 and gno master at
`v0.0.0-20261204112643-4c8ca191a08e`. The network currently runs
`v1.8.1-rc.1`; the APIs used here are present in that tag.

## Deployment record

| Item | Value |
|---|---|
| Chain ID | `onyx-1` (Onyx, latest testnet) |
| Deploy key | `g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf` |
| Core package tx | `w3WjKbfOe04enyBWY53FEbBkgYGDfKvYip02ryrxNl4=` at height 1714676 |
| Realm tx | `DZHpPsiMNfKLgnMbGc9LQjVQRQSKTbmEW1Jd2P61930=` at height 1714684 |
| Gas used | 7,080,173 (core), 34,510,392 (realm) |
| First pool | 0, `Tavern launch draw`, closes at height 1716953, 3 slots |
| First draw | height 1716998, 1 revealed entry, seed `1445449ecffd49670ae83b9dc7d390706fe2ed0e83b872e796ffbe9869d5e75a` |
| Demo pool 1 | `Tarven Bounty`, closes at height 1736209, 5 entries, 1 revealed, 1 of 3 slots filled, seed `b3c4822c979d6bc762cc269178ef1ee31576778540d34e51101d72d49321a9d9` |
| Demo pool | 2, `Tavern December draw`, closes at height 1756591, 5 entries, 3 slots |
| Demo draw | height 1774865, seed `2cbc036326be3c2d7acd93a1667d348705710fd5c5136ee00ff3a7168cdd27bb` |
| Demo winners | `g1kea90vuhq6x6g8qj39wmegymq6x5a0w2zu5ll5`, `g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf`, `g1eds6st5uflh363eh5sqcm9qhjqmqd6zft5t9k6` |

## Links

| Field | Value |
|---|---|
| Realm (testnet) | https://latest.testnets.gno.land/r/g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf/tesserae/v0 |
| Package (testnet) | https://latest.testnets.gno.land/p/g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf/tesserae/core/v0 |
| Chain ID | `onyx-1` |
| RPC | `https://rpc.latest.testnets.gno.land:443` |
| Gnoweb | `https://latest.testnets.gno.land` |
| Public repo | https://github.com/topmember-build/tesserae |
| Demo video | https://youtu.be/9yyj8jsYdjI |
| Hosted app (Vercel) | https://tesserae-draw.vercel.app |

## Before you submit, and during judging

Run the live check:

```sh
node scripts/check-live.mjs
```

It must print `10/10 checks passed`. It reads the chain id, the realm, the realm
proof page, the app, the create page, and pool 2.

If the chain id is no longer `onyx-1`, the testnet rotated. Do not submit a dead
realm link. Redeploy with `docs/DEPLOY.md`, recreate a pool, commit, reveal and
draw it, then update the links here. The film's scenes 3 to 8 would then show the
old chain, so re-record those scenes locally against the new pool, in the same
order and at the same durations. The edit does not move.

## Fallbacks on file

The screenshots below are from pool 0, kept as an earlier fallback. The demo
film and the judged links use pool 2.

- [x] `docs/evidence/realm-page.png`: full-page screenshot of the live realm
- [x] `docs/evidence/pool-drawn.png`: pool 0 after the draw, with winner and seed
- [x] `docs/evidence/proof-page.png`: the realm proof page, recompute line reads "It matches."
- [x] `docs/evidence/app-proof.png`: the same pool verified in the browser
- [ ] `docs/evidence/realm-page.webm`: 20s screen capture (optional)

## Short description (DoraHacks field)

> Tesserae is a provably fair selection realm on Gno.land. Entrants commit a
> secret before a pool closes, reveal it after, and the winner set is a pure
> function of those reveals, recomputable by anyone. Grants, juries, and
> community giveaways stop asking people to trust the organiser.

## Paste-ready fields

**Tagline:** Provably fair draws. Entrants commit, reveal, and anyone can recompute the winner.

**Description:**
Tesserae is a selection realm for the things communities already do by hand:
grant rounds, jury and committee picks, scholarship slots, and giveaway winners.
Every entrant commits `sha256(secret)` before the pool closes and reveals the
secret after. The realm folds the reveals into one seed, ranks each revealed
address, and takes the lowest ranks. The result is a pure function of public
state, so a losing entrant can recompute it, and `Verify(id)` re-runs it on
chain. There is no admin key and no redraw path: the draw is one way.

**How it uses Gno:**

- `r/tesserae` is the stateful realm: pools, entries, commitments, and the
  drawn result. Five mutators, each guarded by block height, plus JSON reads
  for clients.
- `p/tesserae/core` is the stateless package that holds the whole fairness
  algorithm (`Hash32`, `CommitOf`, `SeedFrom`, `Rank`, `Select`, `Verify`). It
  touches no chain state, so it can be read and re-run on its own.
- The realm imports the package instead of copying it. One implementation,
  nothing to keep in sync.
- `Render()` publishes the pool list, the state of each pool, the exact
  command for the next step, and a proof page that recomputes the draw on
  chain.

**Novelty:** most fairness tools stop at publishing a seed. Tesserae publishes
the evidence that the number was fixed before the entries were known, and it
treats the loser's check as the product rather than a footnote.

**Built with:** Gno, TypeScript, Next.js.

## Checklist

- [x] Live deployment on the current testnet
- [x] Public repository
- [x] Genuine Gno component (one realm **and** one package)
- [x] README explains what it does and how to use it
- [x] Demo video shows it working
- [x] Name contains no "Gno" prefix
- [x] Not a duplicate of an existing realm (checked against `awesome-gno` and GitHub search on 2026-12-09)
