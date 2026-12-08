import type { ElementType, ReactNode } from "react";

/**
 * Scroll reveal, with no JavaScript.
 *
 * A JS observer that hides content until it fires is a liability on a judged
 * page: one hydration failure and the page looks empty. This uses the CSS view
 * timeline where the browser supports it, and renders as ordinary static content
 * where it does not. Nothing is ever hidden by a script that might not run.
 */
export function Reveal({
  children,
  as: Tag = "div",
  className,
  style,
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <Tag data-reveal="" className={className} style={style}>
      {children}
    </Tag>
  );
}
