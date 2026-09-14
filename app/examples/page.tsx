import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { PageContainer } from "@/components/PageContainer";
import { WizardProvider } from "@/wizard/WizardProvider";
import { ExampleGrid } from "./ExampleGrid";

export const metadata: Metadata = { title: "Examples" };

export default function ExamplesPage() {
  return (
    <WizardProvider>
      <div className="flex min-h-dvh flex-col">
        <Header variant="landing" />
        <main className="flex-1 pb-20 pt-6 sm:pt-12">
          <PageContainer width="narrow">
            <header className="animate-rise">
              <h1 className="text-[28px] font-bold tracking-[-0.03em] sm:text-[34px]">
                Examples
              </h1>
              <p className="mt-3 max-w-[520px] text-[13.5px] leading-relaxed text-ink-soft">
                Start from a finished brief. Pick one and we&rsquo;ll load it
                into the wizard — every answer stays editable.
              </p>
            </header>

            <ExampleGrid />
          </PageContainer>
        </main>
      </div>
    </WizardProvider>
  );
}
