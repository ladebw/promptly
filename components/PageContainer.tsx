import { cn } from "@/lib/cn";

type ContainerWidth = "page" | "wizard" | "narrow";

const WIDTHS: Record<ContainerWidth, string> = {
  page: "max-w-[1100px]",
  wizard: "max-w-[940px]",
  narrow: "max-w-[720px]",
};

interface PageContainerProps {
  children: React.ReactNode;
  width?: ContainerWidth;
  className?: string;
}

/** Shared horizontal rhythm: 20px gutters on mobile, wider on desktop. */
export function PageContainer({
  children,
  width = "page",
  className,
}: PageContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-5 sm:px-6 lg:px-8",
        WIDTHS[width],
        className,
      )}
    >
      {children}
    </div>
  );
}
