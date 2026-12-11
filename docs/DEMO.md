# The demo

A 72 second product film, recorded from the live app and the live realm. It
follows one pool from the create form to a verified draw, and it treats the
loser's check as the product rather than a footnote.

The film is published separately, and the link is kept in
[`SUBMISSION.md`](SUBMISSION.md).

## Scenes

| # | In | What is on screen |
|---|---|---|
| 1 | 0:00 | The tessera mark assembles, the wordmark rises, the strapline appears. |
| 2 | 0:07 | The live app home, scrolling from the headline to the pool list and the method. |
| 3 | 0:16 | The create form: a title, a closing height, and three slots. Nothing is submitted. |
| 4 | 0:27 | Pool 2, already drawn on chain: five entries, three slots, the seed, and the selected addresses. |
| 5 | 0:39 | The browser proof, recomputing the draw from public data, editing the seed to flip the winners, then restoring it. |
| 6 | 0:54 | The realm proof page in gnoweb, with the same seed, winners, and verdict on chain. |
| 7 | 1:04 | The end card: wordmark, the app link, and the repository link. |

## The one beat that sells it

The proof is the product. The browser and the realm reach the same winner from
the same public inputs, so a losing entrant can check the result without
trusting the organiser or this app. Scene 5 edits one character of the seed
on camera, so the winner list visibly changes, then restores it and the
published draw returns. Scene 6 does the same recompute in gnoweb, on state
that does not depend on the app.

## How it was made

- Scenes 2 to 6 are recordings of the live product. Nothing is staged except
  the example title and closing height typed into the create form.
- The create form stops before signing. No transaction is invented for the
  film.
- Scenes 1 and 7 are rendered from the same type, colour, and grid as the app.
- The soundtrack is synthesized from the interaction cues: paper ticks on the
  tiles, key clicks while typing, a wooden press on each field, mallets and
  brass on the draw and the proof, over one quiet drone. No stock music and no
  stock effects.

## Time and rotation

The film is 72 seconds, 1920 by 1080, 30 frames per second. Scenes 4 to 6 show
the live pool and the live realm, so a testnet rotation makes them stale. The
recordings are made again after a redeploy, against the new pool, and the edit
does not move because every scene keeps its duration.
