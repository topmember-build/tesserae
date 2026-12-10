import type { ChainAdapter } from "./adapter";
import type { Pool } from "./types";
import { select } from "./verify";

/**
 * The mock is a reference implementation of the product, not a stub.
 *
 * Every drawn pool here was generated with the same hash-and-sort the realm
 * uses, so /pool/<id>/proof verifies against this data exactly as it will
 * against the chain. That makes the mock useful twice: you can build the whole
 * UI before the realm is deployed, and if the testnet dies during judging you
 * still have a working, honest demo.
 */

type Row = [addr: string, committed: boolean, revealed: boolean];

const HEIGHT = 128_412;

const P0: Row[] = [
  ["g1dqv6n7tv9mfhht7wug47ksccsp72cw4udqv6n7", true, true],
  ["g19uvkm49jklwd8rjd6vlps5a8agq42lrg9uvkm4", true, true],
  ["g13sppts8xkgs7jqdzkxd6cwj4n0ty90pk3sppts", true, true],
  ["g1tew5qdwmcm6fa0rufq226dgae9g75477tew5qd", true, true],
  ["g1adt8lq0rd0a4f59kznpgmuunhvt36gekadt8lq", true, true],
  ["g10297t6mqqd52yz65a6hr0a64whxvdxg60297t6", true, true],
  ["g12t0mm8w7rzjlwpemlddramgdknweemky2t0mm8", true, true],
  ["g130fmvkarwd3kcmwkhspq47m7mk4du34e30fmvk", true, true],
  ["g1judugwjwh7lyym5fuqyrlth4autv6aj5judugw", true, true],
  ["g19ttcnd49q23y33dymzhve6gw7elfzryh9ttcnd", true, true],
  ["g1qp0zzwmmfp0nkykfh8jtkzadzuen62jcqp0zzw", true, true],
  ["g1pedke67gmmhghwpx7rqs0ld8tf3xpkj0pedke6", true, true],
  ["g1sg06pxeme4n4nfw5wxh4vylhae9ga354sg06px", true, true],
  ["g1xerhquvxnkpyw0qmjzzrmwj29vj7wlrjxerhqu", true, true],
  ["g1s2s932maya2yxak246lt2szk8phsdy4hs2s932", true, true],
  ["g1kgfwkc93epn7uqucshz7ag373pvspgffkgfwkc", true, true],
  ["g1u2evxtyq3jrc55slzjce4wy8sl3dkktxu2evxt", true, true],
  ["g1rsmt28v0pw2f7h2dv8svrmtca9h9w2vvrsmt28", true, true],
  ["g1zevdj6s77rfhe86epsrlm2u4n26vprpkzevdj6", true, true],
  ["g15j2xwdnzt5mjxp8uvaa2glakpvfe87jc5j2xwd", true, true],
  ["g1uheqjy4fgjye5dpu9u928keummlfgrtnuheqjy", true, true],
  ["g1pyq5lyumk9w5vn85ld3pycrnfkv3wdkcpyq5ly", true, true],
  ["g1gaq2xqkt78457t2cvsvufw9w6sgqy387gaq2xq", true, true],
  ["g1wuq899fllu4m90lf5za2y4ypmncuns2rwuq899", true, true],
  ["g17jt8454642k4cwg9vkarlph3xlxqahwx7jt845", true, true],
  ["g1r0dk0qchhjhy7fav0zh9z9dx53umt4sfr0dk0q", true, true],
  ["g1z693afjujk9q2hph5wp3wayyuj6k0ckhz693af", true, true],
  ["g10u3uuqz64r6d783ga9t26zyue8zpxd9a0u3uuq", true, true],
  ["g1qp0zjd0fx7na6ck0zgapzjlr3fjgym4aqp0zjd", true, true],
  ["g1cemcd2ks26k0s6e64vg9mnsyshdr5k85cemcd2", true, true],
  ["g1sm8pl734vmkwgfxdkd2eryvvvhnmf3l0sm8pl7", true, true],
  ["g1y4ut22lprdr5sdk69jlzucxen6hgha32y4ut22", true, true],
  ["g13alx7g06p5jyl0v36lmvkwkh9zdyvwqa3alx7g", true, true],
  ["g1hja8zwdac4muzrj88ql8gex2ehgdejkshja8zw", false, false],
  ["g13w93aneqm0q47u50pmxxyr8glkrmehd73w93an", true, false],
  ["g1kjprftpyz3a2th2czfn79aep430a36fgkjprft", true, false],
  ["g1hjtvpxlqqhtmd0mj8tl8nv9wzwwla4tmhjtvpx", false, false],
  ["g1hs4d4y0dsg98f6tzqcfp76ueawjzcqf4hs4d4y", true, false],
  ["g1cca0x20qsyxc92j8cy7y4agq8qtxl9ndcca0x2", true, false],
  ["g1ythgsesfh8st2jprk9yv6alwmcaf0xdvythgse", false, false],
  ["g17ryql4t7m6f5s66nrvwzq3tj0kae864s7ryql4", true, false],
  ["g1zsxt8hy42prnax70rh7j5ldkcedcuujkzsxt8h", true, false],
  ["g152syj6wy3aj7ql73lsa7kw4mmz0cyhj852syj6", false, false],
  ["g1rnlm6rksa9umh424508e7m7l9dluy9yqrnlm6r", true, false],
  ["g1vp3qp33y8kw28l5mns85extfqft8tspfvp3qp3", true, false],
  ["g1kr8sxdyd8fahf8ag68yk6ssvvy35gnd2kr8sxd", false, false],
  ["g1du504t6uepz82uaa7ar9emg3fsyrl004du504t", true, false],
];

const P0_SEED = "e0bbfa85d6f6160c8af66b56322fe521c621dff3710dbbee2ea68bebf0b5f5eb";

const P0_WINNERS = [
  "g1pyq5lyumk9w5vn85ld3pycrnfkv3wdkcpyq5ly",
  "g1xerhquvxnkpyw0qmjzzrmwj29vj7wlrjxerhqu",
  "g1tew5qdwmcm6fa0rufq226dgae9g75477tew5qd",
  "g1qp0zjd0fx7na6ck0zgapzjlr3fjgym4aqp0zjd",
  "g1u2evxtyq3jrc55slzjce4wy8sl3dkktxu2evxt",
];

const P2: Row[] = [
  ["g1h7uzuse2tr7t4hvvmla5ntkpe3j3anl9h7uzus", true, true],
  ["g19gqqhs9v2p82w0zg5pprztu4wkj9hvf09gqqhs", true, true],
  ["g16302vzekkhwud466sj608zjd2ylq56xl6302vz", true, true],
  ["g1v79hse3uuf9zn6ck2wzsnrrfxadnztkzv79hse", true, true],
  ["g1cs53xdqtwxvgdkl7kxcy83fw8fq2p0gvcs53xd", true, true],
  ["g1jzppw05d9zwyumfted7dkkhay7m7nd85jzppw0", true, true],
  ["g1dw670cd7w2j408dz8vclljkygaxxed6rdw670c", true, true],
  ["g1xgcnzsdnrsq9ymdqtkf6tl2lmnlxvuvhxgcnzs", true, true],
  ["g1xnks0ldk7ne0y7sy2adfppsv2sm5hk0txnks0l", true, true],
  ["g1e4d2mj585ckpuuxfsa8w59vzn2vguhmwe4d2mj", true, true],
  ["g1ma5nkmlptctzcme5az06x7qqqk9yafjcma5nkm", true, true],
  ["g14xxvm0p5px4ag442r73g3wdytj00256r4xxvm0", true, true],
  ["g19edcp8kf0nhaaects7n7thnurmmsctk59edcp8", true, true],
  ["g1qrexcksdcstwatcqtwy4kj2tdkv8yq3hqrexck", true, true],
  ["g1487rzt9wt8j9smel8l74yp4uxda4lxa3487rzt", true, true],
  ["g18p97shky5kpcrqmmmwyge3s6s3sx8npa8p97sh", true, true],
  ["g1lg9urdjk5xqfmml9xhvu5y7uj4uwfw7wlg9urd", true, true],
  ["g18hkrwcv0tdsdk5w089tuqv3dyxrru7d08hkrwc", true, true],
  ["g1dgndqhgxlsglgkf7xy4lvhkhwkqsvt9zdgndqh", true, true],
  ["g1j3y4g8zfy6f4njm2pss3qp0xmxgxqxnuj3y4g8", true, true],
  ["g1ng8nel4vtqlur5y37esvrhuv25q6lqzpng8nel", true, true],
  ["g17fzgfwjvrtxdtv4luh88f0qvd8hl60jf7fzgfw", true, true],
  ["g1m4ra903vsf7nrw42hsmvmln0tdj5meftm4ra90", true, true],
];

const ME = "g1you0qsyxc92j8cy7y4agq8qtxl9ndcca0x20qs";

function rowsToEntries(rows: Row[]) {
  return rows.map(([addr, committed, revealed]) => ({ addr, committed, revealed }));
}

function freshPools(): Pool[] {
  return [
    {
      id: 0,
      title: "Tavern December giveaway",
      owner: P0[21][0],
      closesAt: 128_300,
      maxWinners: 5,
      drawn: true,
      entries: rowsToEntries(P0),
      seed: P0_SEED,
      winners: P0_WINNERS,
    },
    {
      id: 1,
      title: "Grant round 12: reviewer jury",
      owner: P0[3][0],
      closesAt: 128_900,
      maxWinners: 3,
      drawn: false,
      entries: rowsToEntries(P0.slice(0, 12)).map((e, i) => ({
        ...e,
        committed: i < 6,
        revealed: false,
      })),
      seed: "",
      winners: [],
    },
    {
      id: 2,
      title: "Cohort 3 jury selection",
      owner: P2[0][0],
      closesAt: 128_300,
      maxWinners: 2,
      drawn: false,
      entries: rowsToEntries(P2),
      seed: "",
      winners: [],
    },
  ];
}

let pools = freshPools();
let me: string | null = null;

export const mockAdapter: ChainAdapter = {
  mode: "mock",

  async currentHeight() {
    return HEIGHT;
  },

  async listPools() {
    return pools.map((p) => ({ ...p }));
  },

  async getPool(id) {
    const p = pools.find((x) => x.id === id);
    return p ? { ...p } : null;
  },

  async verify(id) {
    const p = pools.find((x) => x.id === id);
    if (!p || !p.drawn) return false;
    const eligible = p.entries.filter((e) => e.revealed).map((e) => e.addr);
    const computed = await select(p.seed, eligible, p.maxWinners);
    return (
      computed.length === p.winners.length &&
      computed.every((w, i) => w === p.winners[i])
    );
  },

  async create(title, closesAt, maxWinners) {
    const id = Math.max(...pools.map((p) => p.id), -1) + 1;
    pools = [
      ...pools,
      {
        id,
        title,
        owner: me ?? ME,
        closesAt,
        maxWinners,
        drawn: false,
        entries: [],
        seed: "",
        winners: [],
      },
    ];
    return id;
  },

  async enter(id) {
    const p = pools.find((x) => x.id === id);
    if (!p) throw new Error("no such pool");
    if (p.entries.some((e) => e.addr === (me ?? ME))) throw new Error("already entered");
    p.entries.push({ addr: me ?? ME, committed: false, revealed: false });
    return null;
  },

  async commit(id, commitment) {
    const p = pools.find((x) => x.id === id);
    if (!p) throw new Error("no such pool");
    const e = p.entries.find((x) => x.addr === (me ?? ME));
    if (!e) throw new Error("enter first");
    if (commitment.length !== 32) throw new Error("commitment must be 32 bytes");
    e.committed = true;
    return null;
  },

  async reveal(id, secret) {
    const p = pools.find((x) => x.id === id);
    if (!p) throw new Error("no such pool");
    const e = p.entries.find((x) => x.addr === (me ?? ME));
    if (!e) throw new Error("not entered");
    if (secret.length !== 32) throw new Error("secret must be 32 bytes");
    e.revealed = true;
    return null;
  },

  async draw(id) {
    const p = pools.find((x) => x.id === id);
    if (!p) throw new Error("no such pool");
    if (p.drawn) throw new Error("already drawn");
    if (HEIGHT < p.closesAt) throw new Error("still open");
    const eligible = p.entries.filter((e) => e.revealed).map((e) => e.addr);
    if (eligible.length === 0) throw new Error("no revealed entries");
    // Deterministic stand-in for the on-chain seed so the mock stays stable.
    const seed = Array.from({ length: 32 }, (_, i) => (id * 31 + i * 7) % 256)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    p.seed = seed;
    p.winners = await select(seed, eligible, p.maxWinners);
    p.drawn = true;
    return null;
  },

  async connect() {
    me = ME;
    return ME;
  },

  address() {
    return me;
  },
};
