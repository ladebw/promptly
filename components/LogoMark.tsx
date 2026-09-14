import { cn } from "@/lib/cn";

interface LogoMarkProps {
  /** Rendered height in pixels; width follows the artwork's aspect ratio. */
  size?: number;
  /** Soft warm halo, used where the mark sits alone on the page. */
  glow?: boolean;
  className?: string;
}

/** The artwork's viewBox is 460x484, so width is derived from height. */
const ASPECT = 460 / 484;

/**
 * The Promptly brand mark, defined once and used by the header lockup, the
 * landing hero and the favicon (`metadata.icons` points at the same file).
 *
 * Decorative everywhere it appears — the wordmark carries the accessible name —
 * so it is hidden from assistive technology rather than announced twice.
 */
export function LogoMark({ size = 22, glow = false, className }: LogoMarkProps) {
  const width = Math.round(size * ASPECT);

  return (
    <span
      className={cn("relative inline-block shrink-0", className)}
      style={{ width, height: size }}
    >
      {glow ? (
        <span
          aria-hidden="true"
          className="absolute rounded-full blur-xl"
          style={{
            inset: -size * 0.32,
            background:
              "radial-gradient(circle, rgba(255,158,104,0.42), rgba(255,158,104,0) 70%)",
          }}
        />
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element -- local SVG mark, no optimisation needed */}
      <img
        src="/promptly-logo-brand.svg"
        alt=""
        aria-hidden="true"
        width={width}
        height={size}
        className="relative block h-full w-full"
      />
    </span>
  );
}
