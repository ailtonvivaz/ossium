"use client";

import { Loader2, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";

export interface AlertDialogProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description?: string;
  actionLabel?: string;
  cancelLabel?: string;
  /** Destructive styling for the primary action (default true) */
  destructive?: boolean;
  /** Show spinner on the action button and block dismiss */
  loading?: boolean;
  onAction?: () => void;
  onCancel?: () => void;
  className?: string;
}

/**
 * Interactive alert dialog for the app (Remocn-inspired layout).
 * The official @remocn/alert-dialog is Remotion timeline–driven; this version
 * works with normal React state in Next.js.
 */
export function AlertDialog({
  open,
  onOpenChange,
  title,
  description,
  actionLabel = "Delete",
  cancelLabel = "Cancel",
  destructive = true,
  loading = false,
  onAction,
  onCancel,
  className,
}: AlertDialogProps) {
  const titleId = useId();
  const descId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Focus cancel by default so Enter doesn’t accidentally confirm delete
    const t = window.setTimeout(() => cancelRef.current?.focus(), 0);
    return () => {
      document.body.style.overflow = prev;
      window.clearTimeout(t);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        e.preventDefault();
        onOpenChange?.(false);
        onCancel?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onOpenChange, onCancel]);

  if (!open) return null;

  const close = () => {
    if (loading) return;
    onOpenChange?.(false);
    onCancel?.();
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      role="presentation"
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
        aria-hidden
        onClick={close}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={`relative w-full max-w-[400px] rounded-xl bg-[#121314] text-[#E5E5E5] p-6 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.55)] ${className || ""}`}
        style={{ border: "1.5px solid #333" }}
      >
        <button
          type="button"
          onClick={close}
          disabled={loading}
          className="absolute top-3.5 right-3.5 p-1 rounded-md text-neutral-500 hover:text-neutral-300 hover:bg-white/[0.04] disabled:opacity-40 transition-colors"
          aria-label="Close"
        >
          <X size={16} />
        </button>

        <h2
          id={titleId}
          className="text-base sm:text-lg font-medium tracking-tight text-white pr-8"
        >
          {title}
        </h2>
        {description ? (
          <p
            id={descId}
            className="mt-2 text-sm leading-relaxed text-neutral-400"
          >
            {description}
          </p>
        ) : null}

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={close}
            disabled={loading}
            className="h-10 px-4 rounded-lg text-sm font-medium text-neutral-200 border border-neutral-700/80 bg-transparent hover:bg-white/[0.04] disabled:opacity-40 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => onAction?.()}
            disabled={loading}
            className={`h-10 px-4 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-70 transition-colors ${
              destructive
                ? "bg-red-600 text-white hover:bg-red-500"
                : "bg-white text-neutral-900 hover:bg-neutral-100"
            }`}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Deleting…</span>
              </>
            ) : (
              actionLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
