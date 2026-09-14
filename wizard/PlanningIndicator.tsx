"use client";

import { cn } from "@/lib/cn";
import { SparkleMark } from "@/components/SparkleMark";

/**
 * The loading state used while the planner works out which questions are still
 * missing. Deliberately quiet: a warm pulse inline with the footer on step 1,
 * and a centred note when the details step has nothing to show yet.
 */

export function PlanningPulse({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid h-[18px] w-[18px] shrink-0 place-items-center",
        className,
      )}
    >
      <span className="animate-halo absolute inset-0 rounded-full border border-accent/45" />
      <span className="h-[6px] w-[6px] rounded-full bg-accent" />
    </span>
  );
}

export function PlanningNote({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      role="status"
      className={cn(
        "flex items-center gap-2.5 text-[12.5px] text-ink-soft",
        className,
      )}
    >
      <PlanningPulse />
      {children}
    </span>
  );
}

export function PlanningBlock({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="animate-rise flex flex-col items-center py-16 text-center sm:py-24">
      <span className="relative grid h-[80px] w-[80px] place-items-center">
        <span className="animate-halo absolute inset-1 rounded-full border border-accent/30" />
        <SparkleMark size={62} className="animate-breathe" />
      </span>
      <h1
        role="status"
        className="mt-6 text-[20px] font-bold tracking-[-0.025em] sm:text-[23px]"
      >
        {title}
      </h1>
      <p className="mt-2 max-w-[380px] text-[12.5px] leading-relaxed text-ink-soft">
        {message}
      </p>
    </div>
  );
}
