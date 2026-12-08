import type { PoolStatus } from "@/lib/types";

const STEPS = [
  { label: "Create", note: "Title, closing height, winner count. Fixed once written." },
  { label: "Commit", note: "Each entrant publishes the hash of a secret." },
  { label: "Close", note: "Entry and commitment stop at the height." },
  { label: "Reveal", note: "Secrets published and checked against commitments." },
  { label: "Draw", note: "Seed folded from reveals; anyone may call it." },
  { label: "Verify", note: "Anyone recomputes the same winners." },
];

function activeIndex(status: PoolStatus): number {
  if (status === "drawn") return 5;
  if (status === "closed") return 3;
  return 1;
}

export function Steps({ status }: { status: PoolStatus }) {
  const active = activeIndex(status);

  return (
    <div className="steps">
      {STEPS.map((s, i) => {
        const cls =
          i < active ? "step step--done" : i === active ? "step step--active" : "step";
        return (
          <div key={s.label} className={cls}>
            <span className="step__num">
              {i < active ? "✓" : String(i + 1).padStart(2, "0")}
            </span>
            <span>
              <span className="step__label">{s.label}</span>
              <span className="step__note" style={{ display: "block" }}>
                {s.note}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
