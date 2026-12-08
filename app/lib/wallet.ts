"use client";

/**
 * Adena, behind one small surface.
 *
 * Every write in the product is a `vm/m_call` to the realm. The realm takes
 * only strings and integers, so there is nothing to encode beyond `String(n)`
 * and hex. That is deliberate, because it is the part no test here can cover.
 */

import { realmPath } from "./rpc";

export interface AdenaAccount {
  address: string;
  name?: string;
}

interface AdenaResponse<T> {
  status: "success" | "failure";
  data?: T;
  type?: string;
  message?: string;
}

interface Adena {
  GetAccount(): Promise<AdenaResponse<{ address: string; name?: string }>>;
  DoContract(tx: {
    messages: {
      type: string;
      value: {
        caller: string;
        send: string;
        pkg_path: string;
        func: string;
        args: string[];
      };
    }[];
    gasFee: string;
    gasWanted: string;
    memo: string;
  }): Promise<AdenaResponse<{ hash?: string; height?: string }>>;
  AddEstablish?(name: string): Promise<AdenaResponse<unknown>>;
}

declare global {
  interface Window {
    adena?: Adena;
  }
}

export class WalletError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WalletError";
  }
}

export function hasWallet(): boolean {
  return typeof window !== "undefined" && !!window.adena;
}

export function walletName(): string {
  return "Adena";
}

export async function connect(): Promise<AdenaAccount> {
  if (!hasWallet()) {
    throw new WalletError(
      "No Gno wallet found. Install Adena, unlock it, and reload this page.",
    );
  }

  const adena = window.adena!;

  // Adena will answer GetAccount without a site connection, then refuse every
  // DoContract with "A connection has not been established." The connection is
  // a separate, explicit approval, so it is requested before anything is signed.
  if (adena.AddEstablish) {
    const est = await adena.AddEstablish("Tesserae");
    const already = /already|established/i.test(est.message ?? "");
    if (est.status !== "success" && !already) {
      throw new WalletError(
        est.message || "the wallet connection was not approved",
      );
    }
  }

  const res = await adena.GetAccount();
  if (res.status !== "success" || !res.data?.address) {
    throw new WalletError(res.message || "wallet did not return an account");
  }
  return { address: res.data.address, name: res.data.name };
}

export interface TxResult {
  hash: string;
}

async function call(
  fn: string,
  args: string[],
  caller: string,
): Promise<TxResult> {
  const pkg = realmPath();
  if (!pkg) throw new WalletError("NEXT_PUBLIC_REALM_PATH is not set");
  if (!hasWallet()) throw new WalletError("wallet not available");

  const res = await window.adena!.DoContract({
    messages: [
      {
        type: "/vm.m_call",
        value: {
          caller,
          send: "",
          pkg_path: pkg,
          func: fn,
          args,
        },
      },
    ],
    gasFee: "1000000ugnot",
    gasWanted: "10000000",
    memo: "tesserae",
  });

  if (res.status !== "success") {
    throw new WalletError(res.message || `${fn} was rejected in the wallet`);
  }
  return { hash: res.data?.hash ?? "" };
}

export function createPool(
  caller: string,
  title: string,
  closesAt: number,
  maxWinners: number,
): Promise<TxResult> {
  return call("Create", [title, String(closesAt), String(maxWinners)], caller);
}

export function enterPool(caller: string, id: number): Promise<TxResult> {
  return call("Enter", [String(id)], caller);
}

export function commitPool(caller: string, id: number, commitHex: string): Promise<TxResult> {
  return call("Commit", [String(id), commitHex], caller);
}

export function revealPool(caller: string, id: number, secretHex: string): Promise<TxResult> {
  return call("Reveal", [String(id), secretHex], caller);
}

export function drawPool(caller: string, id: number): Promise<TxResult> {
  return call("Draw", [String(id)], caller);
}
