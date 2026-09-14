import { Header } from "@/components/Header";
import { PageContainer } from "@/components/PageContainer";
import { PrimaryButton } from "@/components/PrimaryButton";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header variant="landing" />
      <main className="flex flex-1 items-center pb-20 pt-6">
        <PageContainer width="narrow" className="text-center">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            404
          </p>
          <h1 className="mt-3 text-[28px] font-bold tracking-[-0.03em] sm:text-[34px]">
            This page doesn&rsquo;t exist
          </h1>
          <p className="mx-auto mt-3 max-w-[420px] text-[13.5px] leading-relaxed text-ink-soft">
            The link may be out of date. Head back and start a prompt instead.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <PrimaryButton href="/create/goal">
              Create a prompt
            </PrimaryButton>
          </div>
        </PageContainer>
      </main>
    </div>
  );
}
