import Image from 'next/image';

// Intrinsic dimensions of the trimmed brand assets in /public
const LOCKUP = { src: '/strot-logo.png', w: 911, h: 324 }; // mark + "Strot." wordmark
const MARK = { src: '/strot-mark.png', w: 233, h: 324 };    // diamond "S" only

/**
 * Strot brand mark only (the diamond "S"), sized by height in px.
 * Uses the real logo asset from /public.
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <Image
      src={MARK.src}
      alt="Strot"
      width={Math.round((size * MARK.w) / MARK.h)}
      height={size}
      priority
      style={{ display: 'block', width: 'auto', height: size, flexShrink: 0 }}
    />
  );
}

/**
 * Full Strot logo. By default renders the complete lockup image
 * (mark + wordmark). Pass showWord={false} for the mark only.
 * `size` controls the rendered height in px.
 */
export default function Logo({
  size = 28,
  showWord = true,
}: {
  size?: number;
  showWord?: boolean;
}) {
  if (!showWord) {
    return (
      <span className="logo">
        <LogoMark size={size} />
      </span>
    );
  }

  return (
    <span className="logo">
      <Image
        src={LOCKUP.src}
        alt="Strot"
        width={Math.round((size * LOCKUP.w) / LOCKUP.h)}
        height={size}
        priority
        style={{ display: 'block', width: 'auto', height: size }}
      />
    </span>
  );
}
