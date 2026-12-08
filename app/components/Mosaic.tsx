/**
 * The name, drawn.
 *
 * Twenty-five tesserae: a solid diagonal (the fixed rule) and five bronze tiles
 * (the drawn set). It assembles once on load and then only answers the pointer,
 * because the mosaic is the argument (many tiles, one provable picture), not a
 * loading animation.
 */

const KINDS = [
  "solid", "outline", "empty", "empty", "accent",
  "outline", "accent", "empty", "solid", "empty",
  "empty", "empty", "solid", "empty", "accent",
  "empty", "solid", "empty", "accent", "empty",
  "outline", "empty", "accent", "empty", "solid",
];

export function Mosaic({ caption = "25 tiles · 5 drawn" }: { caption?: string }) {
  return (
    <figure className="mosaic-frame" style={{ margin: 0 }}>
      <div className="mosaic-frame__inner" aria-hidden>
        {KINDS.map((kind, i) => (
          <span
            key={i}
            className={`tile tile--${kind}`}
            style={{ ["--i" as string]: String(i % 9) } as React.CSSProperties}
          />
        ))}
      </div>
      <figcaption className="mosaic-caption">
        <span>In entry order</span>
        <span className="nowrap">{caption}</span>
      </figcaption>
    </figure>
  );
}
