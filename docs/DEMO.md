# The demo: 2 minutes, recorded, no live risk

Record it. Never demo live to a judge who is scoring you.

The recording uses the pool that is already drawn on chain, so nothing can
revert halfway through. If a second pool fills with other entrants before you
record, swap it into beats 3 and 4 for a stronger shot.

## Before you record

- The realm page renders and pool 0 is drawn.
- The app is in `chain` mode and `/pool/0/proof` shows "Matches the published
  draw."
- Resolution 1920x1080. Browser font size up one notch.
- Close every other tab and every notification. No music under the voice.

## Shot list

| Time | Shot | Line |
|---|---|---|
| 0:00 | Title card or face | "Every giveaway has the same problem: you trust the person running it." |
| 0:08 | App home | "So here is a draw nobody runs." |
| 0:14 | Realm index | "The pool is on chain. Closing height, entries and winner slots are public, and the source is right here." |
| 0:24 | Realm pool page | "Pool 0 closed at height 1716953. One entrant committed before the close, revealed after, and the draw ran once." |
| 0:36 | Realm proof page | "Here is the part that matters. The seed is the hash of the revealed secrets. Each address is ranked by hashing the seed with the address, and the lowest ranks win." |
| 0:52 | App proof page | "The client recomputes the same draw in this browser. It matches the published result, and the realm's Verify call returns true." |
| 1:05 | Edit one character of the seed | "Change one character and the winner list changes. That is what a seed fixed before the close buys you." |
| 1:18 | Repository, core package file | "The fairness rules are a small package anyone can import. The realm holds state and calls it." |
| 1:28 | Realm page again | "The proof lives on chain at this link. Not on a server I can edit." |
| 1:38 | Title | "Tesserae. Fairness you can check." |

## The one beat that sells it

At 0:36 to 1:05 you are not showing a feature, you are showing that the loser
can check the result. Say that sentence out loud. It is the product.

## Recording

- Windows: `Win` + `Alt` + `R` starts the Game Bar recorder and writes an MP4
  to `Videos\Captures`. OBS is better if you have it.
- Record the whole thing in one pass, then trim the start and end. Three takes
  minimum, keep the second best.
- If a take runs over 2:15, cut the repository beat. The proof beat cannot be
  cut.

## After recording

1. Upload unlisted to YouTube.
2. Paste the link into `docs/SUBMISSION.md` and the README live deployment
   section.
3. Open the link in an incognito window and confirm it plays.

## Checklist before you click submit

- [ ] Realm page renders with no terminal noise
- [ ] Proof page says "It matches."
- [ ] Public repo, MIT licence
- [ ] README has the architecture diagram and the threat model
- [ ] Demo video link works in an incognito window
- [ ] Deployment link opens in an incognito window
- [ ] Project name contains no "Gno" prefix
- [ ] Real Gno component present: the realm and the package
