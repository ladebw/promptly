"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { Logo } from "./Logo";
import { PageContainer } from "./PageContainer";
import { PrimaryButton } from "./PrimaryButton";
import { ProfileMenu } from "./ProfileMenu";

const NAV_ITEMS = [
  { label: "Examples", href: "/examples" },
  { label: "Pricing", href: "/pricing" },
  { label: "Help", href: "/help" },
];

interface HeaderProps {
  /** `wizard` swaps the "Get started" CTA for the account placeholder. */
  variant?: "landing" | "wizard";
}

export function Header({ variant = "landing" }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="relative z-30">
      <PageContainer
        width={variant === "wizard" ? "wizard" : "page"}
        className="flex h-[58px] items-center justify-between gap-3 sm:h-[68px]"
      >
        <Logo />

        <div className="flex items-center gap-1.5 sm:gap-2">
          <nav aria-label="Main" className="hidden items-center gap-0.5 sm:flex">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3 py-2 text-[12.5px] font-medium transition duration-150",
                    active
                      ? "text-ink"
                      : "text-ink-soft hover:bg-white/70 hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {variant === "landing" ? (
            <PrimaryButton href="/create/goal" size="sm" className="ml-0.5">
              Get started
            </PrimaryButton>
          ) : (
            <ProfileMenu />
          )}

          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((value) => !value)}
            className="grid h-[34px] w-[34px] place-items-center rounded-full border border-line bg-card text-ink-soft shadow-soft transition duration-150 hover:border-line-strong hover:text-ink sm:hidden"
          >
            {mobileOpen ? (
              <X className="h-[15px] w-[15px]" strokeWidth={1.9} />
            ) : (
              <Menu className="h-[15px] w-[15px]" strokeWidth={1.9} />
            )}
          </button>
        </div>
      </PageContainer>

      {mobileOpen ? (
        <div className="absolute inset-x-0 top-full px-5 sm:hidden">
          <nav
            aria-label="Main"
            className="animate-pop overflow-hidden rounded-[18px] border border-line bg-surface-solid p-1.5 shadow-lift"
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-[12px] px-3.5 py-2.5 text-[13px] text-ink-soft transition duration-150 hover:bg-accent-lighter hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
            {variant === "landing" ? (
              <Link
                href="/create/goal"
                className="mt-1 block rounded-[12px] bg-accent-lighter px-3.5 py-2.5 text-[13px] font-semibold text-accent-hover"
              >
                Get started
              </Link>
            ) : null}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
