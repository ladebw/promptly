import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { Header } from "@/components/Header";
import { PageContainer } from "@/components/PageContainer";
import { PrimaryButton } from "@/components/PrimaryButton";
import { FaqList } from "./FaqList";

export const metadata: Metadata = { title: "Help" };

export default function HelpPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header variant="landing" />

      <main className="flex-1 pb-20 pt-6 sm:pt-12">
        <PageContainer width="narrow">
          <header className="animate-rise">
            <h1 className="text-[28px] font-bold tracking-[-0.03em] sm:text-[34px]">
              Help &amp; FAQ
            </h1>
            <p className="mt-3 max-w-[520px] text-[13.5px] leading-relaxed text-ink-soft">
              Short answers to the questions we get most. If something is still
              unclear, write to us and we&rsquo;ll help.
            </p>
          </header>

          <FaqList />

          <div className="mt-8 flex flex-col items-start gap-4 rounded-[20px] border border-line bg-accent-lighter/60 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-card text-accent-hover"
              >
                <Mail className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-ink">
                  Still stuck?
                </p>
                <p className="mt-1 text-[12.5px] text-ink-soft">
                  We usually reply within one working day.
                </p>
              </div>
            </div>
            <PrimaryButton
              href="mailto:hello@promptly.app?subject=Promptly%20support"
              size="sm"
            >
              Email support
            </PrimaryButton>
          </div>
        </PageContainer>
      </main>
    </div>
  );
}
