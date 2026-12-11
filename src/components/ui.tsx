"use client";

import Link from "next/link";
import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Icon, type IconName } from "./Icon";
import type { PaymentStatus, UnitStatus } from "@/lib/types";

/* ---------- Buttons ---------- */

type Variant = "primary" | "secondary" | "ghost" | "danger" | "danger-ghost";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand text-white border-brand hover:bg-brand-dark",
  secondary: "bg-white text-ink border-line hover:bg-canvas",
  ghost: "bg-transparent text-brand border-transparent hover:bg-brand-soft",
  danger: "bg-over text-white border-over hover:bg-[#9b1c13]",
  "danger-ghost": "bg-white text-over border-line hover:bg-over-bg",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md";
  icon?: IconName;
}

export function Button({ variant = "secondary", size = "md", icon, className = "", children, type = "button", ...rest }: ButtonProps) {
  const sz = size === "sm" ? "px-2.5 py-1.5 text-[13px] gap-1.5" : "px-3.5 py-[9px] gap-2";
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center whitespace-nowrap rounded-lg border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${sz} ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === "sm" ? 15 : 16} />}
      {children}
    </button>
  );
}

export function LinkButton({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={`rounded text-[13px] font-medium text-brand hover:underline ${className}`}>
      {children}
    </Link>
  );
}

/* ---------- Layout ---------- */

export function Card({ children, className = "", title, action }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode }) {
  return (
    <section className={`rounded-xl border border-line bg-white px-[18px] py-4 ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && <h2 className="text-[15px] font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, sub, actions, back }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-5">
      {back && (
        <Link href={back.href} className="mb-2 inline-flex items-center gap-1 rounded text-[13px] font-medium text-muted hover:text-ink">
          <Icon name="chevronLeft" size={15} />
          {back.label}
        </Link>
      )}
      <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold leading-tight">{title}</h1>
          {sub && <div className="mt-0.5 text-muted">{sub}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
      </div>
    </div>
  );
}

export function ProgressBar({ value, className = "", color }: { value: number; className?: string; color?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={`h-1.5 overflow-hidden rounded bg-track ${className}`} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <i className="block h-full rounded transition-[width] duration-500" style={{ width: `${v}%`, background: color ?? "var(--color-brand)" }} />
    </div>
  );
}

export function Kpi({ label, value, note, bar, valueClass = "" }: { label: string; value: ReactNode; note?: ReactNode; bar?: number; valueClass?: string }) {
  return (
    <div className="rounded-xl border border-line bg-white px-[18px] py-4">
      <div className="text-[13px] text-muted">{label}</div>
      <div className={`tabular mt-1.5 text-[22px] font-bold md:text-[26px] ${valueClass}`}>{value}</div>
      {bar != null && <ProgressBar value={bar} className="mt-2.5" />}
      {note && <div className="mt-1 text-xs text-muted">{note}</div>}
    </div>
  );
}

/* ---------- Chips ---------- */

const CHIP: Record<PaymentStatus, string> = {
  Paid: "bg-paid-bg text-paid",
  Partial: "bg-partial-bg text-partial",
  Overdue: "bg-over-bg text-over",
  Upcoming: "bg-due-bg text-due",
};

export function StatusChip({ status, children }: { status: PaymentStatus; children?: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-semibold ${CHIP[status]}`}>{children ?? status}</span>;
}

export function UnitChip({ status }: { status: UnitStatus }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-semibold ${status === "Occupied" ? "bg-brand-soft text-brand" : "bg-[#eef0f3] text-muted"}`}>
      {status}
    </span>
  );
}

export type Tone = "green" | "amber" | "red" | "blue" | "grey";
const TONE: Record<Tone, string> = {
  green: CHIP.Paid,
  amber: CHIP.Partial,
  red: CHIP.Overdue,
  blue: CHIP.Upcoming,
  grey: "bg-[#eef0f3] text-muted",
};

export function Chip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-semibold ${TONE[tone]}`}>{children}</span>;
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-block whitespace-nowrap rounded-md bg-canvas px-2 py-0.5 text-xs font-medium text-muted">{children}</span>;
}

/* ---------- Forms ---------- */

export function Field({ label, error, hint, children, htmlFor, required }: { label: string; error?: string; hint?: ReactNode; children: ReactNode; htmlFor: string; required?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold">
        {label}
        {required && <span className="text-over"> *</span>}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-xs font-medium text-over">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

const control =
  "w-full rounded-lg border bg-white px-3 py-[9px] text-[14px] text-ink outline-none transition-colors placeholder:text-[#9aa1ab] focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-canvas disabled:text-muted";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input(
  { invalid, className = "", ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid && rest.id ? `${rest.id}-error` : undefined}
      className={`${control} ${invalid ? "border-over" : "border-line"} ${className}`}
      {...rest}
    />
  );
});

export function Select({ invalid, className = "", children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <div className="relative">
      <select
        aria-invalid={invalid || undefined}
        aria-describedby={invalid && rest.id ? `${rest.id}-error` : undefined}
        className={`${control} appearance-none pr-9 ${invalid ? "border-over" : "border-line"} ${className}`}
        {...rest}
      >
        {children}
      </select>
      <Icon name="chevronDown" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
    </div>
  );
}

export function Textarea({ className = "", ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${control} border-line ${className}`} rows={3} {...rest} />;
}

/** A compact labelled select for filter bars. */
export function FilterSelect({ label, value, onChange, children, className = "" }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </Select>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  const id = useId();
  return (
    <div className="relative min-w-0 flex-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <Input id={id} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-9" />
    </div>
  );
}

/* ---------- States ---------- */

export function EmptyState({ icon = "inbox", title, text, action }: { icon?: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand">
        <Icon name={icon} size={20} />
      </div>
      <div className="font-semibold">{title}</div>
      {text && <p className="mt-1 max-w-sm text-[13px] text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-[#e9ecef] ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="mb-2 h-7 w-56" />
      <Skeleton className="mb-6 h-4 w-40" />
      <div className="mb-[18px] grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-line bg-white p-4">
            <Skeleton className="mb-3 h-3.5 w-20" />
            <Skeleton className="h-7 w-24" />
          </div>
        ))}
      </div>
      <div className="grid gap-3.5 lg:grid-cols-[1.7fr_1fr]">
        <div className="rounded-xl border border-line bg-white p-4">
          <Skeleton className="mb-5 h-4 w-44" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="mb-4 h-9 w-full" />
          ))}
        </div>
        <div className="rounded-xl border border-line bg-white p-4">
          <Skeleton className="mb-5 h-4 w-36" />
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="mb-4 h-9 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function Avatar({ name, color = "#1f6f5c", size = 36 }: { name: string; color?: string; size?: number }) {
  const letters = name
    .split(/\s+/)
    .filter((w) => w && !/^al$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: color, fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {letters}
    </span>
  );
}
