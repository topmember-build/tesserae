"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function Header({
  realm,
  preview,
}: {
  realm: string | null;
  preview: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="site-head" data-scrolled={scrolled}>
      <div className="wrap site-head__inner">
        <Link href="/" className="brand" aria-label="Tesserae, home">
          <span className="brand__mark" aria-hidden>
            <i /><i /><i />
            <i /><i /><i />
            <i /><i /><i />
          </span>
          Tesserae
        </Link>

        <nav className="nav" aria-label="Main">
          <Link href="/#pools">Pools</Link>
          <Link href="/new">Open a pool</Link>
          <Link href="/#method">Method</Link>
          {realm ? (
            <a href={realm} target="_blank" rel="noreferrer">
              Realm ↗
            </a>
          ) : null}
          {preview ? <span className="mode-tag">Preview data</span> : null}
        </nav>
      </div>
    </header>
  );
}
