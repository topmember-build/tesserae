import type { PoolStatus } from "@/lib/types";

const LABELS: Record<PoolStatus, string> = {
  open: "Open",
  closed: "Closed",
  drawn: "Drawn",
};

export function StatusMark({ status }: { status: PoolStatus }) {
  return <span className={`tag tag--${status}`}>{LABELS[status]}</span>;
}
