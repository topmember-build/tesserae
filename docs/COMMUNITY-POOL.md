# A community pool

The live demo pool has one entrant. That proves the mechanism, but a draw with
one eligible address cannot show a winner list changing. A pool with three to
five real entrants fixes that, and it is the strongest upgrade left before the
deadline.

Do this only while Onyx is live. If the testnet has rotated, redeploy first with
`docs/DEPLOY.md`.

## 1. Open the pool

1. Open https://tesserae-draw.vercel.app and connect Adena on `onyx-1`.
2. Choose **Open a pool**.
3. Title: `Tavern community draw`.
4. Closing height: `43200` blocks from now, about thirty hours at the current
   block time. Use `69000` if the group spans more than a day. Pick a close that
   lands when every holder can reveal within the hour; a longer close does not
   help if the reveal happens overnight.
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
>    unrevealed entry cannot win. The app keeps one secret per address, so several
>    Adena accounts can share a browser without overwriting each other.
> 5. After height <closing height>, come back to the same page, press **Reveal**,
>    and sign. If the secret is not already stored for this address, paste it from
>    the download first. Do this as soon as the pool closes. Once one reveal is on
>    chain, anyone can call the draw, and an entry that has not revealed by then is
>    out.
>
> The draw runs once. Anyone can call it after the first reveal. The app only says
> a transaction is confirmed after the realm itself shows the change, so a wallet
> receipt is never mistaken for a revealed entry.

## 3. After the close

1. Ask every holder to reveal. An entry that never reveals is excluded, by
   design. Wait until every committed entry has revealed before you draw. The
   app asks for confirmation and names how many would be excluded, but the chain
   does not stop an early draw, and after a draw those entries can never reveal.
2. Open the pool and press **Draw**. It does not matter who calls it.
3. Open **Open the proof**. The verdict should read "Matches the published
   draw."
4. Open the realm proof page and confirm the Verification section says "It
   matches."

## 4. If the pool is used for the film

A fuller pool makes the strongest scene in the film: the seed can be edited on
camera, the ranks recompute, and the winner list really does change. The two pool
scenes are recorded again locally against the new pool. Every scene keeps its
duration, so the edit does not move.

## What not to do

- Do not enter the same pool twice from one address. The realm rejects it.
- Do not publish a secret before the close.
- Do not promise a prize unless you intend to pay it. The draw is real.
