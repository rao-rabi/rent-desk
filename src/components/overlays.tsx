"use client";

import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { Button } from "./ui";
import { useUI } from "@/lib/ui";

function useOverlayBehaviour(open: boolean, onClose: () => void, panel: React.RefObject<HTMLElement | null>) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && panel.current) {
        const items = panel.current.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',
        );
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => {
      const target = panel.current?.querySelector<HTMLElement>("[data-autofocus], input:not([type=hidden]):not([disabled]), select, textarea, button");
      target?.focus();
    }, 30);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, panel]);
}

/** Side panel on desktop, full-screen sheet on mobile. Wraps a form. */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  onSubmit,
  submitLabel = "Save",
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  onSubmit: (e: FormEvent) => void;
  submitLabel?: string;
  footer?: ReactNode;
}) {
  const panel = useRef<HTMLFormElement>(null);
  useOverlayBehaviour(open, onClose, panel);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="anim-fade absolute inset-0 bg-[#0b1f1a]/40" onClick={onClose} aria-hidden="true" />
      <form
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(e);
        }}
        className="anim-slide relative flex h-full w-full flex-col bg-white shadow-2xl md:max-w-[480px]"
      >
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 id="sheet-title" className="text-[17px] font-bold">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
          </div>
          <button type="button" onClick={onClose} className="-mr-1 rounded-lg p-1.5 text-muted hover:bg-canvas hover:text-ink" aria-label="Close">
            <Icon name="x" size={20} />
          </button>
        </header>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">{children}</div>
        <footer className="flex gap-2.5 border-t border-line bg-white px-5 py-4 [&>*]:flex-1 md:[&>*]:flex-none md:justify-end">
          {footer ?? (
            <>
              <Button onClick={onClose}>Cancel</Button>
              <Button type="submit" variant="primary">
                {submitLabel}
              </Button>
            </>
          )}
        </footer>
      </form>
    </div>,
    document.body,
  );
}

/** Small centred dialog. */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  onSubmit,
  role = "dialog",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer: ReactNode;
  onSubmit?: (e: FormEvent) => void;
  role?: "dialog" | "alertdialog";
}) {
  const panel = useRef<HTMLFormElement>(null);
  useOverlayBehaviour(open, onClose, panel);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="anim-fade absolute inset-0 bg-[#0b1f1a]/40" onClick={onClose} aria-hidden="true" />
      <form
        ref={panel}
        role={role}
        aria-modal="true"
        aria-labelledby="modal-title"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit?.(e);
        }}
        className="anim-up relative w-full max-w-md rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-xl"
      >
        <h2 id="modal-title" className="mb-2 text-[17px] font-bold">
          {title}
        </h2>
        <div className="text-[14px] text-muted">{children}</div>
        <div className="mt-5 flex gap-2.5 [&>*]:flex-1 sm:justify-end sm:[&>*]:flex-none">{footer}</div>
      </form>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Delete",
  danger = true,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      role="alertdialog"
      onSubmit={() => {
        onConfirm();
        onClose();
      }}
      footer={
        <>
          <Button onClick={onClose} data-autofocus>
            Cancel
          </Button>
          <Button type="submit" variant={danger ? "danger" : "primary"}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {body}
    </Modal>
  );
}

export function Toaster() {
  const toasts = useUI((s) => s.toasts);
  const dismiss = useUI((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4 md:inset-x-auto md:right-5 md:items-end" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="anim-up pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-[#16181d] px-4 py-3 text-[14px] text-white shadow-xl"
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
              t.kind === "error" ? "bg-over" : t.kind === "info" ? "bg-due" : "bg-accent"
            }`}
          >
            <Icon name={t.kind === "error" ? "alert" : t.kind === "info" ? "info" : "check"} size={14} strokeWidth={2.4} />
          </span>
          <span className="flex-1">{t.message}</span>
          <button onClick={() => dismiss(t.id)} className="rounded p-0.5 text-white/60 hover:text-white" aria-label="Dismiss notification">
            <Icon name="x" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
