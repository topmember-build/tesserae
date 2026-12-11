import type { Pool } from "./types";

/**
 * The last state read from Onyx, bundled so the judged pages survive an RPC
 * outage. It is used only when the public node does not answer, and the page
 * says so in a banner. The proof page still recomputes every draw in the
 * browser from this data, so the arithmetic is live even when the transport is
 * not.
 *
 * Read from gnoweb on 2026-12-11 at height 1779273. If a pool is added or the
 * testnet rotates, regenerate this file from the realm.
 */
export const SNAPSHOT_HEIGHT = 1779273;
export const SNAPSHOT_AT = "2026-12-11";
export const SNAPSHOT_SOURCE = "onyx-1";

export const SNAPSHOT_POOLS: Pool[] = [
  {
    id: 0,
    title: "Tavern launch draw",
    owner: "g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf",
    closesAt: 1716953,
    maxWinners: 3,
    drawn: true,
    entries: [
      {
        addr: "g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf",
        committed: true,
        revealed: true,
      },
    ],
    seed: "1445449ecffd49670ae83b9dc7d390706fe2ed0e83b872e796ffbe9869d5e75a",
    winners: ["g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf"],
  },
  {
    id: 1,
    title: "Tarven Bounty",
    owner: "g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf",
    closesAt: 1736209,
    maxWinners: 3,
    drawn: true,
    entries: [
      {
        addr: "g1kea90vuhq6x6g8qj39wmegymq6x5a0w2zu5ll5",
        committed: true,
        revealed: false,
      },
      {
        addr: "g1eds6st5uflh363eh5sqcm9qhjqmqd6zft5t9k6",
        committed: true,
        revealed: false,
      },
      {
        addr: "g1hkguj6lke3tg63j3qw9tjus4rd4sfkgarrddjs",
        committed: true,
        revealed: false,
      },
      {
        addr: "g1wmtqz9hledsk7x2zgnzndesqu3ffzwdnzj2x96",
        committed: true,
        revealed: false,
      },
      {
        addr: "g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf",
        committed: true,
        revealed: true,
      },
    ],
    seed: "b3c4822c979d6bc762cc269178ef1ee31576778540d34e51101d72d49321a9d9",
    winners: ["g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf"],
  },
  {
    id: 2,
    title: "Tavern December draw",
    owner: "g1eds6st5uflh363eh5sqcm9qhjqmqd6zft5t9k6",
    closesAt: 1756591,
    maxWinners: 3,
    drawn: true,
    entries: [
      {
        addr: "g1eds6st5uflh363eh5sqcm9qhjqmqd6zft5t9k6",
        committed: true,
        revealed: true,
      },
      {
        addr: "g1kea90vuhq6x6g8qj39wmegymq6x5a0w2zu5ll5",
        committed: true,
        revealed: true,
      },
      {
        addr: "g1hkguj6lke3tg63j3qw9tjus4rd4sfkgarrddjs",
        committed: true,
        revealed: true,
      },
      {
        addr: "g1wmtqz9hledsk7x2zgnzndesqu3ffzwdnzj2x96",
        committed: true,
        revealed: true,
      },
      {
        addr: "g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf",
        committed: true,
        revealed: true,
      },
    ],
    seed: "2cbc036326be3c2d7acd93a1667d348705710fd5c5136ee00ff3a7168cdd27bb",
    winners: [
      "g1kea90vuhq6x6g8qj39wmegymq6x5a0w2zu5ll5",
      "g1uz4urwaw5kygywjn3a4w4wd0r78yg768u2nmlf",
      "g1eds6st5uflh363eh5sqcm9qhjqmqd6zft5t9k6",
    ],
  },
];

export function snapshotPool(id: number): Pool | null {
  return SNAPSHOT_POOLS.find((p) => p.id === id) ?? null;
}
