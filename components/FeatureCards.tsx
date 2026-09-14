import { Layers, ListChecks, Sparkles } from "lucide-react";

interface Feature {
  title: string;
  body: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  surface: string;
}

const FEATURES: Feature[] = [
  {
    title: "Simple flow",
    body: "Just describe your idea. We handle the rest.",
    icon: ListChecks,
    surface: "linear-gradient(158deg,#FFF4E9 0%,#FFE6D2 100%)",
  },
  {
    title: "Better results",
    body: "Get clear, detailed, model-ready prompts.",
    icon: Sparkles,
    surface: "linear-gradient(158deg,#F8F2FA 0%,#EDE1F0 100%)",
  },
  {
    title: "Save tokens",
    body: "Less trial and error, more output.",
    icon: Layers,
    surface: "linear-gradient(158deg,#F6F8EE 0%,#E9EFD6 100%)",
  },
];

export function FeatureCards() {
  return (
    <ul className="grid gap-3.5 sm:grid-cols-3 sm:gap-4">
      {FEATURES.map((feature) => {
        const Icon = feature.icon;
        return (
          <li
            key={feature.title}
            className="rounded-[20px] p-5 sm:p-6"
            style={{
              background: feature.surface,
              boxShadow:
                "0 1px 2px rgba(95,61,38,0.04), 0 20px 44px -34px rgba(95,61,38,0.5)",
            }}
          >
            <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-white/75 text-accent-hover ring-1 ring-inset ring-white/70">
              <Icon className="h-[17px] w-[17px]" strokeWidth={1.9} />
            </span>
            <h2 className="mt-4 text-[14px] font-bold tracking-[-0.02em]">
              {feature.title}
            </h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-soft">
              {feature.body}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
