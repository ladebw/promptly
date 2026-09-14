import { Header } from "@/components/Header";
import { PageContainer } from "@/components/PageContainer";
import { ProgressStepper } from "@/components/ProgressStepper";
import { WizardChrome } from "@/wizard/WizardChrome";
import { WizardProvider } from "@/wizard/WizardProvider";

export default function CreateLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <WizardProvider>
      <div className="flex min-h-dvh flex-col">
        <Header variant="wizard" />
        <main className="flex-1 pb-20 pt-1 sm:pt-3">
          <PageContainer width="wizard">
            <ProgressStepper />
            <WizardChrome>{children}</WizardChrome>
          </PageContainer>
        </main>
      </div>
    </WizardProvider>
  );
}
