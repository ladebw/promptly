"use client";

import { cn } from "@/lib/cn";

interface ReviewRowProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  onEdit: () => void;
  className?: string;
}

export function ReviewRow({
  icon,
  label,
  value,
  onEdit,
  className,
}: ReviewRowProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 px-4 py-3.5 transition duration-150 hover:bg-accent-lighter/35 sm:px-5",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="mt-[1px] grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[9px] bg-accent-lighter text-accent-hover"
      >
        {icon}
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
        <span className="shrink-0 text-[12px] font-medium text-ink-muted sm:w-[160px]">
          {label}
        </span>
        <span className="min-w-0 flex-1 break-words text-[13px] leading-relaxed text-ink">
          {value || <span className="text-ink-muted">Not provided</span>}
        </span>
      </div>

      <button
        type="button"
        onClick={onEdit}
        className="shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold text-ink-soft transition duration-150 hover:bg-accent-lighter hover:text-accent-hover"
      >
        Edit
        <span className="sr-only"> {label}</span>
      </button>
    </div>
  );
}
