"use client";

import { useWizard } from "./WizardProvider";

/**
 * Holds the step content back until localStorage has been read, so the first
 * client render always matches the server render.
 */
export function WizardChrome({ children }: { children: React.ReactNode }) {
  const { hydrated } = useWizard();

  if (!hydrated) {
    return (
      <div className="mt-8 space-y-4 sm:mt-11" aria-hidden="true">
        <div className="h-7 w-2/3 max-w-[400px] animate-pulse rounded-full bg-cream" />
        <div className="h-4 w-1/2 max-w-[300px] animate-pulse rounded-full bg-cream/90" />
        <div className="mt-7 h-[150px] w-full animate-pulse rounded-[16px] bg-cream/70" />
      </div>
    );
  }

  return <div className="mt-7 sm:mt-10">{children}</div>;
}
