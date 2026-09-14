import { cn } from "@/lib/cn";

interface StepHeaderProps {
  title: string;
  subtitle?: string;
  className?: string;
}

export function StepHeader({ title, subtitle, className }: StepHeaderProps) {
  return (
    <header className={cn("animate-rise", className)}>
      <h1 className="text-[23px] leading-[1.18] font-bold tracking-[-0.028em] sm:text-[27px]">
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-2 max-w-[560px] text-[13px] leading-relaxed text-ink-soft sm:text-[13.5px]">
          {subtitle}
        </p>
      ) : null}
    </header>
  );
}

interface SectionLabelProps {
  children: React.ReactNode;
  className?: string;
}

export function SectionLabel({ children, className }: SectionLabelProps) {
  return (
    <h2
      className={cn(
        "text-[12.5px] font-semibold tracking-[-0.01em] text-ink",
        className,
      )}
    >
      {children}
    </h2>
  );
}
