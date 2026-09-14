"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

interface SparkleMarkProps {
  /** Outer box size in pixels; the star itself is ~62% of it. */
  size?: number;
  className?: string;
}

const STAR =
  "M24 1.6c1.15 11.9 8.75 19.5 20.65 20.65C32.75 23.4 25.15 31 24 42.9 22.85 31 15.25 23.4 3.35 22.25 15.25 21.1 22.85 13.5 24 1.6Z";

/**
 * The warm four-point sparkle used above the generating and result screens.
 * Drawn inline so it stays crisp and needs no image asset.
 */
export function SparkleMark({ size = 76, className }: SparkleMarkProps) {
  const gradientId = useId().replace(/:/g, "");
  const starSize = Math.round(size * 0.62);

  return (
    <span
      aria-hidden="true"
      className={cn("relative grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
    >
      <span
        className="absolute inset-0 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255,150,95,0.34) 0%, rgba(255,178,128,0.16) 42%, rgba(255,190,150,0) 72%)",
        }}
      />
      <svg
        viewBox="0 0 48 48"
        className="relative drop-shadow-[0_6px_14px_rgba(236,120,62,0.35)]"
        style={{ width: starSize, height: starSize }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#FFE3C4" />
            <stop offset="42%" stopColor="#FFAE79" />
            <stop offset="100%" stopColor="#F5803F" />
          </linearGradient>
        </defs>
        <path d={STAR} fill={`url(#${gradientId})`} />
      </svg>
      <span
        className="absolute rounded-full bg-accent"
        style={{
          width: Math.max(4, Math.round(size * 0.075)),
          height: Math.max(4, Math.round(size * 0.075)),
          right: Math.round(size * 0.13),
          top: Math.round(size * 0.12),
          opacity: 0.75,
        }}
      />
    </span>
  );
}
