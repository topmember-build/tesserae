# The demo

A 120 second product film, recorded from the live app and the live realm. It
opens on why the product exists, shows the problem in three failures, then
follows a pool from the create form to a verified draw. It treats the loser's
check as the product rather than a footnote.

The film is published at <https://youtu.be/9yyj8jsYdjI>. The link is also kept
in [`SUBMISSION.md`](SUBMISSION.md).

## Scenes

| # | In | What is on screen |
|---|---|---|
| 1 | 0:00 | Ink open. "Every draw asks for trust." Then the tessera cells land and the wordmark arrives. |
| 2 | 0:09 | Ink problem card. Three failures enter one at a time: private list, chosen seed, result as a promise. |
| 3 | 0:21 | The live app home, scrolling to the method, then the four moves in a spotlight. |
| 4 | 0:33 | The create form: a title, a closing block height, and three slots. Nothing is submitted. |
| 5 | 0:45 | Pool 1: five entries, one reveal. The ledger shows why an entry that never reveals cannot win. |
| 6 | 0:57 | Pool 2: five entries, three slots, the public seed, and the selected addresses in rank order. |
| 7 | 1:08 | The browser proof, recomputing the draw from public data, editing the seed to flip the winners, then restoring it. |
| 8 | 1:23 | The realm proof page in gnoweb, with the same seed and the realm's own verification. |
| 9 | 1:34 | The build card: the core, the realm, the test output, and the closing rule. |
| 10 | 1:50 | A share card with the claim and the URL, then a dark sign-off. |

## The one beat that sells it

The proof is the product. The browser and the realm reach the same winner from
the same public inputs, so a losing entrant can check the result without
trusting the organiser or this app. Scene 7 edits one character of the seed on
camera, so the winner list visibly changes, then restores it and the published
draw returns. Scene 8 reads the realm's own proof page, on state that does not
depend on the app.

## How it was made

- Scenes 3 to 8 are recordings of the live product and the live realm. Nothing
  is staged except the example title and closing height typed into the create
  form.
- The create form stops before signing. No transaction is invented for the
  film.
- Scenes 1, 2, 9 and 10 are rendered from the same type, colour, and grid as the
  app.
- The soundtrack is synthesized from the interaction cues: paper ticks on the
  tiles, key clicks while typing, a wooden press on each field, a brush on
  every pointer glide and scroll, a graphite scratch as each annotation line
  draws, mallets and brass on the draw and the proof, over one quiet drone. The
  drone steps back under each cue so the small sounds stay audible. No stock
  music and no stock effects.
- Every scene is performed 1.2x slower than real time and sampled back to true
  30 fps, so there are no held frames and no judder on text. There is no camera
  push in this cut.

## Time and rotation

The film is 120 seconds, 1920 by 1080, 30 frames per second. Scenes 3 to 8 show
the live pools and the live realm, so a testnet rotation makes them stale. The
recordings are made again after a redeploy, against a new pool, and the edit
does not move because every scene keeps its duration. The regeneration commands
are in `demo/README.md`.
