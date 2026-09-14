import Link from "next/link";
import { cn } from "@/lib/cn";
import { LogoMark } from "./LogoMark";

interface LogoProps {
  href?: string;
  className?: string;
  /** Mark height in pixels; the wordmark scales with the layout, not the mark. */
  size?: number;
}

/** Brand lockup: the Promptly mark plus the wordmark. */
export function Logo({ href = "/", className, size = 22 }: LogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-full transition duration-150 hover:opacity-90",
        className,
      )}
    >
      <LogoMark size={size} />
      <span className="text-[15.5px] font-bold tracking-[-0.025em] text-ink">
        Promptly
      </span>
    </Link>
  );
}
