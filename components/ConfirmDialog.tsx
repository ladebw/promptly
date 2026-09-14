"use client";

import { useEffect, useRef } from "react";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SecondaryButton } from "@/components/SecondaryButton";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Small confirmation modal — the only blocking interaction in the wizard. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }

    document.addEventListener("keydown", onKeyDown);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center px-5">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onCancel}
        className="absolute inset-0 h-full w-full cursor-default bg-[#3b2a20]/25 backdrop-blur-[2px]"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="promptly-confirm-title"
        aria-describedby="promptly-confirm-description"
        tabIndex={-1}
        className="relative w-full max-w-[400px] animate-pop rounded-[22px] border border-line bg-surface-solid p-6 shadow-lift outline-none"
      >
        <h2
          id="promptly-confirm-title"
          className="text-[17px] font-bold tracking-[-0.02em]"
        >
          {title}
        </h2>
        <p
          id="promptly-confirm-description"
          className="mt-2 text-[13px] leading-relaxed text-ink-soft"
        >
          {description}
        </p>
        <div className="mt-6 flex items-center justify-end gap-2">
          <SecondaryButton variant="outline" onClick={onCancel}>
            {cancelLabel}
          </SecondaryButton>
          <PrimaryButton onClick={onConfirm}>{confirmLabel}</PrimaryButton>
        </div>
      </div>
    </div>
  );
}
