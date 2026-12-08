"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Numbers count once, when they are first seen, and stop.
 *
 * A counter that re-runs on every re-render is the tell of a template. This one
 * fires on intersection, finishes, and leaves the DOM alone.
 */
export function CountUp({
  to,
  format = (n) => n.toLocaleString("en-US"),
  duration = 1100,
}: {
  to: number;
  format?: (n: number) => string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [shown, setShown] = useState(0);
  const done = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || to === 0) {
      setShown(to);
      return;
    }

    const start = () => {
      if (done.current) return;
      done.current = true;
      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 4);
        setShown(Math.round(to * eased));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if (typeof IntersectionObserver === "undefined") {
      start();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          start();
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);

    /*
     * A late-loading layout, a container query, or an observer that never fires
     * would otherwise leave a true number as a false zero. After a short grace
     * period the final value is simply written, animation be damned: a wrong
     * statistic is worse than a static one.
     */
    const grace = window.setTimeout(() => {
      if (done.current) return;
      done.current = true;
      setShown(to);
      io.disconnect();
    }, 1600);

    return () => {
      window.clearTimeout(grace);
      io.disconnect();
    };
  }, [to, duration]);

  return (
    <span ref={ref} className="tnum">
      {format(shown)}
    </span>
  );
}
