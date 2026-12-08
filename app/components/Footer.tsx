import Link from "next/link";

export function Footer({
  realm,
  repo,
}: {
  realm: string | null;
  repo: string | null;
}) {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div className="site-foot__top">
          <div>
            <div className="site-foot__mark">Tesserae</div>
            <p className="lede" style={{ fontSize: 15, maxWidth: "32ch" }}>
              A draw nobody runs. Commit before the close, reveal after, and
              anyone can recompute the result.
            </p>
          </div>

          <nav className="site-foot__col" aria-label="Product">
            <span className="label">Product</span>
            <Link href="/#pools">Pools</Link>
            <Link href="/new">Open a pool</Link>
            <Link href="/#method">Method</Link>
            <Link href="/chain-check">Chain check</Link>
          </nav>

          <nav className="site-foot__col" aria-label="Elsewhere">
            <span className="label">Elsewhere</span>
            {realm ? (
              <a href={realm} target="_blank" rel="noreferrer">
                Realm on Gno.land <span className="arrow" aria-hidden>↗</span>
              </a>
            ) : (
              <span style={{ fontSize: 13.5, color: "var(--muted)" }}>
                Realm not configured
              </span>
            )}
            {repo ? (
              <a href={repo} target="_blank" rel="noreferrer">
                Source <span className="arrow" aria-hidden>↗</span>
              </a>
            ) : null}
            <a href="#top" style={{ color: "var(--muted)" }}>
              Back to top ↑
            </a>
          </nav>
        </div>

        <div className="site-foot__fine">
          <span>Provably fair selection · Gno.land</span>
          <span>Commit · Reveal · Draw · Verify</span>
        </div>
      </div>
    </footer>
  );
}
