"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RotateCcw, UserRound } from "lucide-react";
import { cn } from "@/lib/cn";
import { useWizard } from "@/wizard/WizardProvider";

const MENU_ITEMS = [
  { label: "Help & FAQ", href: "/help" },
  { label: "Examples", href: "/examples" },
  { label: "Pricing", href: "/pricing" },
];

export function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { resetTo } = useWizard();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function handleStartOver() {
    setOpen(false);
    resetTo("demo");
    router.push("/create/goal");
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account and session"
        className="grid h-[34px] w-[34px] place-items-center rounded-full border border-line bg-card text-ink-soft shadow-soft transition duration-150 hover:-translate-y-px hover:border-line-strong hover:text-ink"
      >
        <UserRound className="h-[15px] w-[15px]" strokeWidth={1.8} />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Account and session"
          className="absolute right-0 top-[calc(100%+9px)] z-40 w-[224px] origin-top-right animate-pop overflow-hidden rounded-[18px] border border-line bg-surface-solid p-1.5 shadow-lift"
        >
          <p className="px-3 pb-1.5 pt-2 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-muted">
            Guest session
          </p>
          {MENU_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              role="menuitem"
              className="block rounded-[12px] px-3 py-2 text-[12.5px] text-ink-soft transition duration-150 hover:bg-accent-lighter hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
          <div className="my-1.5 h-px bg-line" />
          <button
            type="button"
            role="menuitem"
            onClick={handleStartOver}
            className={cn(
              "flex w-full items-center gap-2 rounded-[12px] px-3 py-2 text-left text-[12.5px]",
              "text-ink-soft transition duration-150 hover:bg-accent-lighter hover:text-ink",
            )}
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.9} />
            Start over
          </button>
        </div>
      ) : null}
    </div>
  );
}
