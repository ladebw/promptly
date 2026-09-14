import type { Metadata } from "next";
import { Check } from "lucide-react";
import { Header } from "@/components/Header";
import { PageContainer } from "@/components/PageContainer";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SecondaryButton } from "@/components/SecondaryButton";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Pricing" };

const PLANS = [
  {
    name: "Free",
    price: "$0",
    cadence: "forever",
    blurb: "Try the full flow and see how a structured brief feels.",
    features: [
      "Unlimited prompt drafts",
      "All five wizard steps",
      "Copy prompts into any tool",
    ],
    cta: "Start creating",
    href: "/create/goal",
    featured: false,
  },
  {
    name: "Pro",
    price: "$12",
    cadence: "per month",
    blurb: "For people who write prompts every single day.",
    features: [
      "Model-specific optimisation",
      "Saved prompt library",
      "Priority generation queue",
    ],
    cta: "Start with Pro",
    href: "/create/goal",
    featured: true,
  },
  {
    name: "Studio",
    price: "$39",
    cadence: "per month",
    blurb: "For teams producing creative at volume.",
    features: [
      "Shared brand voice",
      "Team workspaces",
      "Bulk prompt generation",
    ],
    cta: "Talk to us",
    href: "/help",
    featured: false,
  },
];

export default function PricingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header variant="landing" />

      <main className="flex-1 pb-20 pt-6 sm:pt-12">
        <PageContainer>
          <header className="animate-rise mx-auto max-w-[560px] text-center">
            <h1 className="text-[30px] font-bold tracking-[-0.032em] sm:text-[38px]">
              Simple pricing
            </h1>
            <p className="mt-3 text-[13.5px] leading-relaxed text-ink-soft sm:text-[14.5px]">
              Start free. Upgrade when prompt writing becomes part of your day.
            </p>
          </header>

          <ul className="mt-10 grid gap-4 sm:mt-14 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <li
                key={plan.name}
                className={cn(
                  "flex flex-col rounded-[22px] border p-6 shadow-soft",
                  plan.featured
                    ? "border-accent/45 bg-accent-lighter/70"
                    : "border-line bg-surface-solid",
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[14px] font-bold tracking-[-0.02em]">
                    {plan.name}
                  </h2>
                  {plan.featured ? (
                    <span className="rounded-full bg-card px-2.5 py-1 text-[10.5px] font-semibold text-accent-hover">
                      Most popular
                    </span>
                  ) : null}
                </div>

                <p className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-[32px] font-bold tracking-[-0.04em]">
                    {plan.price}
                  </span>
                  <span className="text-[12px] text-ink-muted">
                    {plan.cadence}
                  </span>
                </p>

                <p className="mt-3 text-[12.5px] leading-relaxed text-ink-soft">
                  {plan.blurb}
                </p>

                <ul className="mt-5 flex-1 space-y-2.5">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-[12.5px] text-ink-soft"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-[3px] grid h-[15px] w-[15px] shrink-0 place-items-center rounded-full bg-card text-accent-hover"
                      >
                        <Check className="h-[9px] w-[9px]" strokeWidth={3.4} />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <div className="mt-6">
                  {plan.featured ? (
                    <PrimaryButton href={plan.href} fullWidth>
                      {plan.cta}
                    </PrimaryButton>
                  ) : (
                    <SecondaryButton href={plan.href} variant="outline" fullWidth>
                      {plan.cta}
                    </SecondaryButton>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-8 text-center text-[11.5px] text-ink-muted">
            Prices are indicative while Promptly is in preview. No card required.
          </p>
        </PageContainer>
      </main>
    </div>
  );
}
