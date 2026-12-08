# The demo: 2 minutes, three takes, no live risk

Record it. Never demo live to a judge who is scoring you.

## Before you record

- Deploy is live and the realm page renders.
- One pool already fully closed, revealed and drawn, with **real** entrants.
- A second, empty pool ready to create on camera.
- Screen resolution 1920×1080. Terminal and browser font size up one notch.
- No music under the voice. If you want music, put it under the first and last
  five seconds only.

## Shot list

| Time | Shot | Line |
|---|---|---|
| 0:00 | Face or title card | “Every giveaway has the same problem: you trust the person running it.” |
| 0:08 | Hosted app | “So here is a draw nobody runs.” |
| 0:15 | Create pool | “Title, closing height, three winners.” |
| 0:25 | Split screen, 3 to 5 real people | “Five real people join.” *(their wallets, their faces)* |
| 0:40 | Live entries table filling | “One entry per address.” |
| 0:50 | Close, then reveals arriving | “They publish their secrets. The chain checks each one against a commitment made before the close.” |
| 1:05 | Draw executes | “Draw.” |
| 1:10 | Winners appear | “Three winners. Seed published.” |
| 1:20 | Proof page | “Here is the part that matters.” |
| 1:25 | Verifier / second tab | “Same seed, same entrants, same winners. Every time. Anyone.” |
| 1:40 | Try to draw again | *Revert.* “I cannot redraw. There is no admin key to do it with.” |
| 1:50 | Realm page in gnoweb | “And the proof lives on chain, permanently, at this link.” |
| 1:57 | Title | “Tesserae. Fairness you can check.” |

## The one beat that sells it

At 1:20 to 1:40 you are not showing a feature, you are showing that **the loser can
check the result**. Say it out loud. That sentence is the product.

## Take discipline

- Three takes minimum. Keep the second-best.
- If a take runs over 2:15, cut the create-pool section; the proof beat is the
  one that cannot be cut.
- Upload unlisted to YouTube and put the link in the DoraHacks submission *and*
  the README.

## Checklist before you click submit

- [ ] Realm page renders with no terminal noise
- [ ] Proof page shows `Recomputed on chain: matches`
- [ ] Public repo, MIT or Apache-2.0 licence
- [ ] README has the architecture diagram and the threat model
- [ ] Demo video link works in an incognito window
- [ ] Deployment link opens in an incognito window
- [ ] Project name contains no “Gno” prefix
- [ ] Real Gno component present: the realm *and* the package
