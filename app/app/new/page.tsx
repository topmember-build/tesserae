import Link from "next/link";
import { CreateForm } from "@/components/CreateForm";
import { Reveal } from "@/components/Reveal";
import { adapter } from "@/lib/adapter";
import { fmtInt } from "@/lib/format";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export default async function NewPoolPage() {
  const height = await adapter.currentHeight().catch(() => 0);

  return (
    <section className="page">
      <div className="wrap">
        <div className="crumbs">
          <Link href="/">Pools</Link>
          <span aria-hidden>/</span>
          <span>open</span>
        </div>

        <div className="kicker" style={{ marginBottom: 18 }}>Open a pool</div>
        <div className="split" style={{ marginTop: 26 }}>
          <div>
            <h1 className="page-title" style={{ marginBottom: 16 }}>
              Set the rules <em style={{ fontStyle: "italic", color: "var(--accent)" }}>once</em>.
            </h1>
            <p className="lede" style={{ marginBottom: 44 }}>
              A pool has three settings and no owner override. The closing height is
              fixed at creation, entries cannot be removed, and the draw runs once.
              If you need to change something, open another pool. That is the point.
            </p>

            <Reveal>
              <CreateForm height={height} />
            </Reveal>
          </div>

          <aside className="aside">
            <div className="panel panel--plain" style={{ borderColor: "var(--rule)" }}>
              <div className="label" style={{ marginBottom: 12 }}>What you cannot do later</div>
              <ol style={{ margin: 0, paddingLeft: 16, fontSize: 13.5, lineHeight: 1.8, color: "var(--ink-2)" }}>
                <li>Edit the title.</li>
                <li>Move the closing height.</li>
                <li>Remove an entry you dislike.</li>
                <li>Draw a second time.</li>
              </ol>
            </div>

            <p className="note" style={{ marginTop: 0 }}>
              Current height <span className="mono">{fmtInt(height)}</span>, read from
              the configured node. If that number looks stuck, the RPC is probably
              wrong rather than the chain.
            </p>

            {adapter.mode === "mock" ? (
              <p className="note" style={{ marginTop: 0 }}>
                Running on preview data? The form is visible, the transaction is not.
                Switch the app to chain mode with the realm path set.
              </p>
            ) : null}
          </aside>
        </div>
      </div>
    </section>
  );
}
