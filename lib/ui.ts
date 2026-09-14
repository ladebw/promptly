export type ControlSize = "sm" | "md" | "lg";

export const PRIMARY_SIZES: Record<ControlSize, string> = {
  sm: "h-9 px-4 text-[12.5px]",
  md: "h-11 px-5 text-[13.5px]",
  lg: "h-12 px-7 text-[14px]",
};

export const SECONDARY_SIZES: Record<ControlSize, string> = {
  sm: "h-9 px-3.5 text-[12.5px]",
  md: "h-11 px-[18px] text-[13.5px]",
  lg: "h-12 px-5 text-[14px]",
};

export const PRIMARY_BASE =
  "p-primary inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition duration-150 hover:-translate-y-px active:translate-y-0 disabled:pointer-events-none disabled:opacity-55";

export const SECONDARY_BASE =
  "inline-flex select-none items-center justify-center gap-2 rounded-full font-medium tracking-[-0.005em] transition duration-150 hover:-translate-y-px active:translate-y-0 disabled:pointer-events-none disabled:opacity-50";

export const SECONDARY_VARIANTS = {
  ghost: "text-ink-soft hover:bg-white/75 hover:text-ink",
  outline:
    "border border-line bg-card text-ink-soft shadow-soft hover:border-line-strong hover:text-ink",
} as const;

export type SecondaryVariant = keyof typeof SECONDARY_VARIANTS;
