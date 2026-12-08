import Link from "next/link";

export default function NotFound() {
  return (
    <section className="page">
      <div className="wrap">
        <div className="kicker" style={{ marginBottom: 20 }}>404</div>
        <h1 className="page-title">No such pool.</h1>
        <p className="lede" style={{ marginTop: 18 }}>
          It may never have existed, or the id is wrong. The settled ones are on the
          index.
        </p>
        <Link href="/" className="btn" style={{ marginTop: 28 }}>
          Back to pools <span className="btn__arr" aria-hidden>→</span>
        </Link>
      </div>
    </section>
  );
}
