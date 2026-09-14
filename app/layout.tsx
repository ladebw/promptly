import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { BackgroundDecor } from "@/components/BackgroundDecor";
import "./globals.css";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Promptly — Turn your ideas into perfect prompts",
    template: "%s · Promptly",
  },
  description:
    "Tell us what you want. We'll ask the right questions and create a professional, model-specific prompt.",
  // Single source of truth for the brand mark: the same file the header uses.
  icons: { icon: "/promptly-logo-brand.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={geistSans.variable}>
      {/*
        Browser extensions inject attributes onto <body> before React hydrates
        (ColorZilla adds `cz-shortcut-listen`, Grammarly adds `data-gr-*`).
        React cannot patch those, so it logs a hydration error that has nothing
        to do with this app. `suppressHydrationWarning` covers this element's
        own attributes and text only — it does not hide real mismatches deeper
        in the tree.
      */}
      <body suppressHydrationWarning>
        <BackgroundDecor />
        {children}
      </body>
    </html>
  );
}
