type Kind = "est" | "inv" | "vis";

/**
 * Evidence label used across the site:
 * est = established in the field, inv = under investigation by us, vis = vision.
 */
export function Chip({ kind, children }: { kind: Kind; children: React.ReactNode }) {
  return <span className={`chip chip-${kind}`}>{children}</span>;
}

export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <ellipse cx="16" cy="16" rx="13" ry="5.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <ellipse
        cx="16"
        cy="16"
        rx="13"
        ry="5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        transform="rotate(60 16 16)"
        opacity=".45"
      />
      <circle cx="16" cy="16" r="2.6" fill="var(--color-teal)" />
    </svg>
  );
}

export function SectionHead({
  index,
  label,
  children,
  sub,
}: {
  index: string;
  label: string;
  children: React.ReactNode;
  sub?: React.ReactNode;
}) {
  return (
    <div className="wrap">
      <p className="idx rv">
        ( {index} ) &nbsp;{label}
      </p>
      <h2 className="mega rv">{children}</h2>
      {sub ? <p className="sub rv">{sub}</p> : null}
    </div>
  );
}
