# A community pool for the film

The live pool in the demo has one entrant. That proves the mechanism, but a draw
with one eligible address cannot show a winner list changing. A pool with three
to five real entrants fixes that, and it is the strongest upgrade left before
the deadline.

Do this only while Onyx is live. If the testnet has rotated, redeploy first with
`docs/DEPLOY.md`.

## 1. Open the pool

1. Open https://tesserae-draw.vercel.app and connect Adena on `onyx-1`.
2. Choose **Open a pool**.
3. Title: `Tavern community draw`.
4. Closing height: `43200` blocks from now, about thirty hours at the current
   block time. Use `69000` if the group spans more than a day.
5. Slots: `3`.
6. Sign the transaction, then copy the pool URL and the closing height.

## 2. Send this to each holder

> Tesserae is running a real draw on the Gno Onyx testnet. You need Adena and a
> little testnet GNOT.
>
> 1. Open <pool link>.
> 2. Connect Adena.
> 3. Press **Enter** and sign the transaction. This publishes a commitment, not
>    your secret.
> 4. Download the secret file and keep it. Without it you cannot reveal, and an
>    unrevealed entry cannot win.
> 5. After height <closing height>, come back to the same page, press **Reveal**,
>    paste the secret, and sign.
>
> The draw runs once. Anyone can call it after the first reveal.

## 3. After the close

1. Ask every holder to reveal. An entry that never reveals is excluded, by
   design.
2. Open the pool and press **Draw**. It does not matter who calls it.
3. Open **Open the proof**. The verdict should read "Matches the published
   draw."
4. Open the realm proof page and confirm the Verification section says "It
   matches."

## 4. Re-record the two scenes

In `demo/record.mjs`, point the pool and proof URLs in scenes 04 and 05 at the
new pool id. Then:

```sh
cd demo
node record.mjs 04-pool 05-proof
node audio.mjs
node encode.mjs 04-pool 05-proof
node encode.mjs --film
```

The durations do not change, so the edit does not move. Scene 5 can now edit one
character of the seed on camera: the ranks recompute and the winner list
changes, which is the most persuasive shot in the film.

## What not to do

- Do not enter the same pool twice from one address. The realm rejects it.
- Do not publish a secret before the close.
- Do not promise a prize unless you intend to pay it. The draw is real.
