"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Sheet } from "../overlays";
import { Field, Input, Select, Textarea } from "../ui";
import { Icon } from "../Icon";
import { TenantPicker } from "./TenantPicker";
import { useStore } from "@/lib/store";
import { toast, useUI } from "@/lib/ui";
import { outstanding } from "@/lib/selectors";
import {
  addDays,
  addMonths,
  currentMonth,
  formatMonth,
  formatOMR,
  formatSize,
  shiftMonth,
  todayISO,
} from "@/lib/format";
import { DOCUMENT_TYPES, PAYMENT_METHODS, type DocumentType, type PaymentMethod } from "@/lib/types";

type Errors = Record<string, string | undefined>;
const hasErrors = (e: Errors) => Object.values(e).some(Boolean);

export function GlobalSheets() {
  const sheet = useUI((s) => s.sheet);
  const close = useUI((s) => s.closeSheet);
  // Keyed so each opening starts with fresh state.
  if (!sheet) return null;
  if (sheet.kind === "tenant") return <TenantForm key="tenant" onClose={close} unitId={sheet.unitId} propertyId={sheet.propertyId} />;
  if (sheet.kind === "payment") return <PaymentForm key="payment" onClose={close} tenantId={sheet.tenantId} month={sheet.month} />;
  return <DocumentForm key="document" onClose={close} tenantId={sheet.tenantId} />;
}

/* ---------------- Add tenant ---------------- */

function TenantForm({ onClose, unitId: presetUnit, propertyId: presetProperty }: { onClose: () => void; unitId?: string; propertyId?: string }) {
  const properties = useStore((s) => s.properties);
  const units = useStore((s) => s.units);
  const addTenant = useStore((s) => s.addTenant);
  const router = useRouter();

  const presetU = units.find((u) => u.id === presetUnit);
  const start0 = todayISO();
  const [f, setF] = useState({
    name: "",
    phone: "+968 ",
    email: "",
    nationalId: "",
    propertyId: presetU?.propertyId ?? presetProperty ?? "",
    unitId: presetU?.status === "Vacant" ? presetU.id : "",
    contractStart: start0,
    contractEnd: addDays(addMonths(start0, 12), -1),
    monthlyRent: presetU ? String(presetU.monthlyRent) : "",
    deposit: presetU ? String(presetU.monthlyRent) : "",
    notes: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  const vacant = units.filter((u) => u.propertyId === f.propertyId && u.status === "Vacant");

  const validate = (): Errors => {
    const e: Errors = {};
    if (!f.name.trim()) e.name = "Enter the tenant's name";
    if (f.phone.replace(/[^\d]/g, "").length < 8) e.phone = "Enter a valid phone number";
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Enter a valid email address";
    if (f.nationalId.replace(/\D/g, "").length < 4) e.nationalId = "Enter at least 4 digits";
    if (!f.propertyId) e.propertyId = "Choose a property";
    if (!f.unitId) e.unitId = f.propertyId && !vacant.length ? "This property has no vacant units" : "Choose a unit";
    if (!f.contractStart) e.contractStart = "Choose a start date";
    if (!f.contractEnd) e.contractEnd = "Choose an end date";
    else if (f.contractStart && f.contractEnd <= f.contractStart) e.contractEnd = "End date must be after the start date";
    if (!(Number(f.monthlyRent) > 0)) e.monthlyRent = "Rent must be more than 0";
    if (f.deposit !== "" && Number(f.deposit) < 0) e.deposit = "Deposit can't be negative";
    return e;
  };

  const submit = () => {
    const e = validate();
    setErrors(e);
    if (hasErrors(e)) return;
    const digits = f.nationalId.replace(/\D/g, "");
    const id = addTenant({
      name: f.name.trim(),
      phone: f.phone.trim(),
      email: f.email.trim(),
      nationalId: `••••${digits.slice(-4)}`,
      unitId: f.unitId,
      contractStart: f.contractStart,
      contractEnd: f.contractEnd,
      monthlyRent: Number(f.monthlyRent),
      deposit: Number(f.deposit || 0),
      notes: f.notes.trim(),
    });
    const unit = units.find((u) => u.id === f.unitId);
    toast(`${f.name.trim()} added to ${unit?.label}. Unit marked as occupied.`);
    onClose();
    router.push(`/tenants/${id}`);
  };

  return (
    <Sheet open onClose={onClose} title="Add tenant" description="Creates the tenancy and this month's rent record." onSubmit={submit} submitLabel="Add tenant">
      <Field label="Full name" htmlFor="t-name" error={errors.name} required>
        <Input id="t-name" value={f.name} onChange={(e) => set("name", e.target.value)} invalid={!!errors.name} placeholder="e.g. Hilal Al Rashdi" autoComplete="off" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone" htmlFor="t-phone" error={errors.phone} required>
          <Input id="t-phone" type="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} invalid={!!errors.phone} />
        </Field>
        <Field label="National ID / Resident card" htmlFor="t-nid" error={errors.nationalId} hint="Only the last 4 digits are kept" required>
          <Input id="t-nid" inputMode="numeric" value={f.nationalId} onChange={(e) => set("nationalId", e.target.value)} invalid={!!errors.nationalId} placeholder="e.g. 12345678" />
        </Field>
      </div>
      <Field label="Email" htmlFor="t-email" error={errors.email}>
        <Input id="t-email" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} invalid={!!errors.email} placeholder="name@example.com" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Property" htmlFor="t-prop" error={errors.propertyId} required>
          <Select
            id="t-prop"
            value={f.propertyId}
            invalid={!!errors.propertyId}
            onChange={(e) => setF((p) => ({ ...p, propertyId: e.target.value, unitId: "", monthlyRent: "", deposit: "" }))}
          >
            <option value="">Select property</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Unit" htmlFor="t-unit" error={errors.unitId} hint={f.propertyId ? `${vacant.length} vacant` : undefined} required>
          <Select
            id="t-unit"
            value={f.unitId}
            invalid={!!errors.unitId}
            disabled={!f.propertyId}
            onChange={(e) => {
              const u = units.find((x) => x.id === e.target.value);
              setF((p) => ({ ...p, unitId: e.target.value, monthlyRent: u ? String(u.monthlyRent) : "", deposit: u ? String(u.monthlyRent) : "" }));
            }}
          >
            <option value="">{f.propertyId ? (vacant.length ? "Select vacant unit" : "No vacant units") : "Choose property first"}</option>
            {vacant.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label} · {formatOMR(u.monthlyRent)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contract start" htmlFor="t-start" error={errors.contractStart} required>
          <Input id="t-start" type="date" value={f.contractStart} onChange={(e) => set("contractStart", e.target.value)} invalid={!!errors.contractStart} />
        </Field>
        <Field label="Contract end" htmlFor="t-end" error={errors.contractEnd} required>
          <Input id="t-end" type="date" value={f.contractEnd} onChange={(e) => set("contractEnd", e.target.value)} invalid={!!errors.contractEnd} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Monthly rent (OMR)" htmlFor="t-rent" error={errors.monthlyRent} required>
          <Input id="t-rent" type="number" min="0" step="any" inputMode="decimal" value={f.monthlyRent} onChange={(e) => set("monthlyRent", e.target.value)} invalid={!!errors.monthlyRent} />
        </Field>
        <Field label="Deposit (OMR)" htmlFor="t-dep" error={errors.deposit}>
          <Input id="t-dep" type="number" min="0" step="any" inputMode="decimal" value={f.deposit} onChange={(e) => set("deposit", e.target.value)} invalid={!!errors.deposit} />
        </Field>
      </div>
      <Field label="Notes" htmlFor="t-notes">
        <Textarea id="t-notes" value={f.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Optional" />
      </Field>
    </Sheet>
  );
}

/* ---------------- Record payment ---------------- */

function PaymentForm({ onClose, tenantId: presetTenant, month: presetMonth }: { onClose: () => void; tenantId?: string; month?: string }) {
  const tenants = useStore((s) => s.tenants);
  const payments = useStore((s) => s.payments);
  const recordPayment = useStore((s) => s.recordPayment);

  const thisMonth = currentMonth();
  const months = useMemo(() => {
    const set = new Set<string>([shiftMonth(thisMonth, 1)]);
    for (let i = 0; i < 6; i++) set.add(shiftMonth(thisMonth, -i));
    payments.forEach((p) => set.add(p.month));
    return [...set].sort().reverse();
  }, [payments, thisMonth]);

  const balanceFor = (tid: string, m: string) => {
    const p = payments.find((x) => x.tenantId === tid && x.month === m);
    if (p) return { due: p.amountDue, left: outstanding(p), exists: true };
    const t = tenants.find((x) => x.id === tid);
    return { due: t?.monthlyRent ?? 0, left: t?.monthlyRent ?? 0, exists: false };
  };

  /** Default month: the oldest month this tenant still owes, else this month. */
  const defaultMonthFor = (tid: string) => {
    const owed = payments.filter((p) => p.tenantId === tid && outstanding(p) > 0).sort((a, b) => a.month.localeCompare(b.month))[0];
    return owed?.month ?? thisMonth;
  };

  const initialMonth = presetMonth ?? (presetTenant ? defaultMonthFor(presetTenant) : thisMonth);
  const [f, setF] = useState({
    tenantId: presetTenant ?? "",
    month: initialMonth,
    amount: presetTenant ? String(balanceFor(presetTenant, initialMonth).left || "") : "",
    date: todayISO(),
    method: "Bank transfer" as PaymentMethod,
    reference: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const bal = f.tenantId ? balanceFor(f.tenantId, f.month) : null;
  const tenant = tenants.find((t) => t.id === f.tenantId);

  const pickTenant = (tid: string) => {
    const m = defaultMonthFor(tid);
    setF((p) => ({ ...p, tenantId: tid, month: m, amount: String(balanceFor(tid, m).left || "") }));
    setErrors((e) => ({ ...e, tenantId: undefined, amount: undefined }));
  };
  const pickMonth = (m: string) => {
    setF((p) => ({ ...p, month: m, amount: p.tenantId ? String(balanceFor(p.tenantId, m).left || "") : p.amount }));
    setErrors((e) => ({ ...e, amount: undefined }));
  };

  const submit = () => {
    const e: Errors = {};
    const amount = Number(f.amount);
    if (!f.tenantId) e.tenantId = "Choose a tenant";
    if (!(amount > 0)) e.amount = "Amount must be more than 0";
    else if (bal && bal.left === 0) e.amount = `${formatMonth(f.month)} is already paid in full`;
    else if (bal && amount > bal.left) e.amount = `Amount is more than the ${formatOMR(bal.left)} outstanding`;
    if (!f.date) e.date = "Choose the payment date";
    if (f.method !== "Cash" && !f.reference.trim()) e.reference = f.method === "Cheque" ? "Enter the cheque number" : "Enter the transfer reference";
    setErrors(e);
    if (hasErrors(e)) return;
    recordPayment({ tenantId: f.tenantId, month: f.month, amount, date: f.date, method: f.method, reference: f.reference.trim() });
    const left = bal ? bal.left - amount : 0;
    toast(
      left > 0
        ? `Partial payment of ${formatOMR(amount)} recorded for ${tenant?.name}. ${formatOMR(Math.round(left * 1000) / 1000)} still due.`
        : `${formatOMR(amount)} received from ${tenant?.name}. ${formatMonth(f.month)} is fully paid.`,
    );
    onClose();
  };

  return (
    <Sheet open onClose={onClose} title="Record payment" description="Full or partial payments are both supported." onSubmit={submit} submitLabel="Record payment">
      <Field label="Tenant" htmlFor="p-tenant" error={errors.tenantId} required>
        <TenantPicker id="p-tenant" value={f.tenantId} onChange={pickTenant} invalid={!!errors.tenantId} />
      </Field>
      <Field label="Rent month" htmlFor="p-month" required>
        <Select id="p-month" value={f.month} onChange={(e) => pickMonth(e.target.value)}>
          {months.map((m) => (
            <option key={m} value={m}>
              {formatMonth(m)}
            </option>
          ))}
        </Select>
      </Field>
      {bal && (
        <div className="flex items-center justify-between rounded-lg bg-canvas px-3.5 py-2.5 text-[13px]">
          <span className="text-muted">
            Rent {formatOMR(bal.due)}
            {!bal.exists && " (new record)"}
          </span>
          <span className={`font-semibold ${bal.left > 0 ? "text-over" : "text-paid"}`}>{bal.left > 0 ? `${formatOMR(bal.left)} outstanding` : "Paid in full"}</span>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (OMR)" htmlFor="p-amount" error={errors.amount} required>
          <Input id="p-amount" type="number" min="0" step="any" inputMode="decimal" value={f.amount} onChange={(e) => setF((p) => ({ ...p, amount: e.target.value }))} invalid={!!errors.amount} />
        </Field>
        <Field label="Payment date" htmlFor="p-date" error={errors.date} required>
          <Input id="p-date" type="date" value={f.date} onChange={(e) => setF((p) => ({ ...p, date: e.target.value }))} invalid={!!errors.date} />
        </Field>
      </div>
      <Field label="Method" htmlFor="p-method" required>
        <Select id="p-method" value={f.method} onChange={(e) => setF((p) => ({ ...p, method: e.target.value as PaymentMethod }))}>
          {PAYMENT_METHODS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </Select>
      </Field>
      <Field
        label={f.method === "Cheque" ? "Cheque number" : f.method === "Cash" ? "Receipt number" : "Transfer reference"}
        htmlFor="p-ref"
        error={errors.reference}
        required={f.method !== "Cash"}
      >
        <Input id="p-ref" value={f.reference} onChange={(e) => setF((p) => ({ ...p, reference: e.target.value }))} invalid={!!errors.reference} placeholder={f.method === "Cash" ? "Optional" : ""} />
      </Field>
    </Sheet>
  );
}

/* ---------------- Upload document ---------------- */

function DocumentForm({ onClose, tenantId: presetTenant }: { onClose: () => void; tenantId?: string }) {
  const tenants = useStore((s) => s.tenants);
  const addDocument = useStore((s) => s.addDocument);
  const [tenantId, setTenantId] = useState(presetTenant ?? "");
  const [type, setType] = useState<DocumentType>("Lease contract");
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const takeFile = (fl: FileList | null) => {
    const picked = fl?.[0];
    if (!picked) return;
    // Only the name and size are kept; the contents are never read or stored.
    setFile({ name: picked.name, size: picked.size });
    setErrors((e) => ({ ...e, file: undefined }));
  };

  const submit = () => {
    const e: Errors = {};
    if (!tenantId) e.tenantId = "Choose a tenant";
    if (!file) e.file = "Choose a file to upload";
    setErrors(e);
    if (hasErrors(e) || !file) return;
    addDocument({ tenantId, type, fileName: file.name, size: file.size });
    toast(`${file.name} uploaded for ${tenants.find((t) => t.id === tenantId)?.name}`);
    onClose();
  };

  return (
    <Sheet open onClose={onClose} title="Upload document" description="Demo only: the file name and size are saved, not the file." onSubmit={submit} submitLabel="Upload">
      <Field label="Tenant" htmlFor="d-tenant" error={errors.tenantId} required>
        <TenantPicker id="d-tenant" value={tenantId} onChange={(v) => { setTenantId(v); setErrors((x) => ({ ...x, tenantId: undefined })); }} invalid={!!errors.tenantId} includeFormer />
      </Field>
      <Field label="Document type" htmlFor="d-type" required>
        <Select id="d-type" value={type} onChange={(e) => setType(e.target.value as DocumentType)}>
          {DOCUMENT_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
      </Field>
      <Field label="File" htmlFor="d-file" error={errors.file} required>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            takeFile(e.dataTransfer.files);
          }}
          className={`flex flex-col items-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors ${
            drag ? "border-brand bg-brand-soft" : errors.file ? "border-over/50" : "border-line"
          }`}
        >
          <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-brand">
            <Icon name={file ? "check" : "upload"} size={18} />
          </span>
          {file ? (
            <>
              <div className="max-w-full break-all font-semibold">{file.name}</div>
              <div className="text-xs text-muted">{formatSize(file.size)}</div>
            </>
          ) : (
            <div className="text-[13px] text-muted">Drag a file here, or</div>
          )}
          <button type="button" onClick={() => inputRef.current?.click()} className="mt-2 rounded font-semibold text-brand hover:underline">
            {file ? "Choose a different file" : "Browse your computer"}
          </button>
          <input id="d-file" ref={inputRef} type="file" className="sr-only" onChange={(e) => takeFile(e.target.files)} />
        </div>
      </Field>
    </Sheet>
  );
}
