# Evidence

Screenshots and captures of the live realm, kept because testnets rotate and a
dead link is a disqualification.

Captured on Onyx (`onyx-1`) on 2026-12-08 at height 1717024, after the first
live draw:

| File | What it shows |
|---|---|
| `realm-page.png` | The realm index: one pool, drawn, with the entry and winner counts. |
| `pool-drawn.png` | Pool 0 after `Draw`: the winner, the seed, and the link to the proof. |
| `proof-page.png` | The realm proof page: seed, eligible entries, winners, and the on chain recompute line. |
| `app-proof.png` | The same pool verified in the browser by the Next.js client, which recomputes the draw from the seed alone. |

The pool that produced them is `Tavern launch draw`, pool 0, closing height
1716953, drawn at height 1716998 with seed
`1445449ecffd49670ae83b9dc7d390706fe2ed0e83b872e796ffbe9869d5e75a` and
`Verify(0)` returning true.

A 20 second screen capture is optional. The screenshots carry the same
information and do not need a video codec to read.

Name the testnet in the commit message that adds new captures, for example
`evidence: onyx-1, height 1717024`. When a testnet dies, the files stay useful
and the date is on record.
