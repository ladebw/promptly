import { ArrowRight } from "lucide-react";
import { FeatureCards } from "@/components/FeatureCards";
import { Header } from "@/components/Header";
import { LogoMark } from "@/components/LogoMark";
import { PageContainer } from "@/components/PageContainer";
import { PrimaryButton } from "@/components/PrimaryButton";

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header variant="landing" />

      <main className="flex-1 pb-16 pt-8 sm:pt-14">
        <PageContainer>
          <section className="text-center">
            <LogoMark size={62} glow className="animate-float" />

            <h1 className="mx-auto mt-7 max-w-[640px] text-[34px] leading-[1.12] font-bold tracking-[-0.035em] sm:text-[46px] lg:text-[50px]">
              Turn your ideas
              <br />
              into <span className="text-gradient-accent">perfect prompts</span>
            </h1>

            <p className="mx-auto mt-5 max-w-[440px] text-[13.5px] leading-[1.75] text-ink-soft sm:text-[14.5px]">
              Tell us what you want. We&rsquo;ll ask the right questions and
              create a professional, model-specific prompt.
            </p>

            <div className="mt-8 flex justify-center sm:mt-10">
              <PrimaryButton
                href="/create/goal"
                size="lg"
                iconRight={
                  <ArrowRight className="h-4 w-4" strokeWidth={2.3} />
                }
              >
                Create a prompt
              </PrimaryButton>
            </div>
          </section>

          <section className="mt-16 sm:mt-24" aria-label="Why Promptly">
            <FeatureCards />
          </section>

          <p className="mt-12 text-center text-[11.5px] text-ink-muted sm:mt-14">
            Works with ChatGPT, Claude, Gemini, Midjourney, Veo, Kling and more.
          </p>
        </PageContainer>
      </main>
    </div>
  );
}
