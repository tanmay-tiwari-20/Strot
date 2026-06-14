import React from 'react';

/**
 * Strot brand mark — a rounded cobalt diamond with an angular "S" cut,
 * echoing the supplied logo. Pure SVG so it scales crisply at any size.
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {/* Rounded diamond (square rotated 45°) */}
      <rect
        x="17"
        y="17"
        width="66"
        height="66"
        rx="15"
        transform="rotate(45 50 50)"
        fill="var(--brand, #3B5BFF)"
      />
      {/* Angular S in negative space (white) */}
      <path
        d="M63 35 L41 35 L41 49 L59 49 L59 65 L37 65"
        stroke="#FFFFFF"
        strokeWidth="11"
        strokeLinecap="square"
        strokeLinejoin="miter"
        fill="none"
      />
    </svg>
  );
}

/** Full lockup: mark + "Strot." wordmark. */
export default function Logo({
  size = 28,
  showWord = true,
}: {
  size?: number;
  showWord?: boolean;
}) {
  return (
    <span className="logo">
      <LogoMark size={size} />
      {showWord && (
        <span className="logo-word">
          <b>Strot</b>
          <span className="logo-dot">.</span>
        </span>
      )}
    </span>
  );
}
