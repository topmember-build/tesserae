"use client";

import { useEffect, useState } from "react";
import { SNAPSHOT_AT, SNAPSHOT_HEIGHT } from "@/lib/snapshot";

/**
 * Shown only when the public RPC is not answering. The pages themselves have
 * already fallen back to the bundled chain state, so the banner names that
 * state and links to the realm instead of pretending the transport is fine.
 */
export function NodeBanner({ realm }: { realm: string | null }) {
  const [down, setDown] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((body: { live?: boolean }) => {
        if (mounted && body.live === false) setDown(true);
      })
      .catch(() => {
        if (mounted) setDown(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!down) return null;

  return (
    <div className="node-note" role="status">
      <div className="wrap node-note__inner">
        <span className="mono node-note__tag">Node quiet</span>
        <p>
          The Onyx RPC is not answering. These pages show the last state read
          from chain on {SNAPSHOT_AT} at height{" "}
          {SNAPSHOT_HEIGHT.toLocaleString("en-US")}. The draw is still verifiable
          in gnoweb.
        </p>
        {realm ? (
          <a className="node-note__link" href={realm} target="_blank" rel="noreferrer">
            Open the realm <span aria-hidden>↗</span>
          </a>
        ) : null}
      </div>
    </div>
  );
}
