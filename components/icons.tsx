import type { SVGProps } from "react";

type GlyphProps = SVGProps<SVGSVGElement>;

/**
 * Minimal monochrome platform glyphs, drawn locally so the app ships no brand
 * asset files. Sized and coloured with Tailwind classes.
 */
function Glyph({ children, ...props }: GlyphProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function InstagramGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.2" />
      <circle cx="12" cy="12" r="4.1" />
      <circle cx="17.1" cy="6.9" r="0.9" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function FacebookGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.1 8.4h-1.4c-1.1 0-1.7.6-1.7 1.7v6.5" />
      <path d="M10.2 12.3h4.4" />
    </Glyph>
  );
}

export function TikTokGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <path d="M14.3 4.4c.5 2.1 1.9 3.4 4 3.6" />
      <path d="M14.3 4.4V14.7a3.6 3.6 0 1 1-3.2-3.58" />
    </Glyph>
  );
}

export function YouTubeGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <rect x="2.8" y="6.2" width="18.4" height="11.6" rx="3.4" />
      <path d="M10.7 9.6 15 12l-4.3 2.4z" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function LinkedInGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="4.4" />
      <path d="M7.9 10.6V16.4" />
      <path d="M7.9 7.7v.02" />
      <path d="M11.5 16.4v-3.2a2 2 0 0 1 4 0v3.2" />
    </Glyph>
  );
}

export function GlobeGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3.1 12h17.8" />
      <path d="M12 3c2.6 2.7 2.6 15.3 0 18" />
      <path d="M12 3c-2.6 2.7-2.6 15.3 0 18" />
    </Glyph>
  );
}

export const PLATFORM_GLYPHS = {
  instagram: InstagramGlyph,
  facebook: FacebookGlyph,
  tiktok: TikTokGlyph,
  youtube: YouTubeGlyph,
  linkedin: LinkedInGlyph,
  other: GlobeGlyph,
} as const;
