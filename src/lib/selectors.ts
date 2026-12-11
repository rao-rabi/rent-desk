import { currentMonth, daysBetween, monthOf, shiftMonth, todayISO } from "./format";
import type { ContractStatus, DemoData, Expense, InventoryItem, Payment, PaymentStatus, Tenant, Unit } from "./types";

export function paymentStatus(p: Payment, today = todayISO()): PaymentStatus {
  if (p.amountPaid >= p.amountDue) return "Paid";
  if (p.dueDate < today) return "Overdue";
  if (p.amountPaid > 0) return "Partial";
  return "Upcoming";
}

export const outstanding = (p: Payment) => Math.max(0, Math.round((p.amountDue - p.amountPaid) * 1000) / 1000);

export function byId<T extends { id: string }>(items: T[]): Map<string, T> {
  return new Map(items.map((i) => [i.id, i]));
}

export function activeTenantForUnit(tenants: Tenant[], unitId: string): Tenant | undefined {
  return tenants.find((t) => t.active && t.unitId === unitId);
}

export function propertyStats(data: Pick<DemoData, "units" | "tenants">, propertyId: string) {
  const units = data.units.filter((u) => u.propertyId === propertyId);
  const occupied = units.filter((u) => u.status === "Occupied").length;
  const unitIds = new Set(units.map((u) => u.id));
  const rentRoll = data.tenants
    .filter((t) => t.active && unitIds.has(t.unitId))
    .reduce((sum, t) => sum + t.monthlyRent, 0);
  return { total: units.length, occupied, rentRoll, pct: units.length ? Math.round((occupied / units.length) * 100) : 0 };
}

export function dashboardKpis(data: DemoData) {
  const month = currentMonth();
  const today = todayISO();
  const totalUnits = data.units.length;
  const occupied = data.units.filter((u: Unit) => u.status === "Occupied").length;
  const monthPayments = data.payments.filter((p) => p.month === month);
  const due = monthPayments.reduce((s, p) => s + p.amountDue, 0);
  const collected = monthPayments.reduce((s, p) => s + Math.min(p.amountPaid, p.amountDue), 0);
  // Overdue covers every month, not only the current one.
  const overdue = data.payments.filter((p) => paymentStatus(p, today) === "Overdue");
  const overdueTenants = new Set(overdue.map((p) => p.tenantId));
  return {
    properties: data.properties.length,
    totalUnits,
    occupancy: totalUnits ? Math.round((occupied / totalUnits) * 100) : 0,
    occupied,
    due,
    collected,
    collectedPct: due ? Math.round((collected / due) * 100) : 0,
    overdueCount: overdueTenants.size,
    overdueAmount: overdue.reduce((s, p) => s + outstanding(p), 0),
  };
}

export function expiringContracts(tenants: Tenant[], withinDays = 90) {
  const today = todayISO();
  return tenants
    .filter((t) => t.active)
    .map((t) => ({ tenant: t, days: daysBetween(today, t.contractEnd) }))
    .filter((x) => x.days >= 0 && x.days <= withinDays)
    .sort((a, b) => a.days - b.days);
}

export function contractProgress(t: Tenant) {
  const today = todayISO();
  const total = Math.max(1, daysBetween(t.contractStart, t.contractEnd));
  const elapsed = Math.min(total, Math.max(0, daysBetween(t.contractStart, today)));
  return { pct: Math.round((elapsed / total) * 100), daysLeft: daysBetween(today, t.contractEnd) };
}

const STATUS_ORDER: Record<PaymentStatus, number> = { Overdue: 0, Partial: 1, Upcoming: 2, Paid: 3 };
export const statusRank = (s: PaymentStatus) => STATUS_ORDER[s];

const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function contractStatus(t: Tenant, today = todayISO()): ContractStatus {
  if (!t.active) return "Ended";
  const days = daysBetween(today, t.contractEnd);
  return days < 0 ? "Expired" : days <= 90 ? "Expiring" : "Active";
}

export function contractRef(t: Tenant, unitLabel: string | undefined): string {
  return `LC-${t.contractStart.slice(0, 4)}-${(unitLabel ?? "NA").replace(/[^A-Za-z0-9]/g, "").toUpperCase()}`;
}

export const isLowStock = (i: InventoryItem) => i.minQuantity > 0 && i.quantity < i.minQuantity;

/** Rent collected and money spent in each of the last n months, oldest first. */
export function monthlyCashflow(data: Pick<DemoData, "payments" | "expenses">, n = 6) {
  const now = currentMonth();
  return Array.from({ length: n }, (_, i) => {
    const month = shiftMonth(now, i - n + 1);
    const income = data.payments.filter((p) => p.month === month).reduce((s, p) => s + Math.min(p.amountPaid, p.amountDue), 0);
    const spent = data.expenses.filter((e) => monthOf(e.date) === month).reduce((s, e) => s + e.amount, 0);
    return { month, income: round3(income), spent: round3(spent), net: round3(income - spent) };
  });
}

export function expensesByCategory(expenses: Expense[]) {
  const totals = new Map<string, number>();
  for (const e of expenses) totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount);
  return [...totals].map(([category, amount]) => ({ category, amount: round3(amount) })).sort((a, b) => b.amount - a.amount);
}

/** Active contracts ending in each of the next n months, starting with this one. */
export function contractsEndingByMonth(tenants: Tenant[], n = 12) {
  const now = currentMonth();
  return Array.from({ length: n }, (_, i) => {
    const month = shiftMonth(now, i);
    return { month, count: tenants.filter((t) => t.active && monthOf(t.contractEnd) === month).length };
  });
}

/** This month's rent split into collected, overdue and not yet due. */
export function rentBreakdown(payments: Payment[]) {
  const month = currentMonth();
  const out = { collected: 0, overdue: 0, later: 0 };
  for (const p of payments) {
    if (p.month !== month) continue;
    out.collected += Math.min(p.amountPaid, p.amountDue);
    if (paymentStatus(p) === "Overdue") out.overdue += outstanding(p);
    else out.later += outstanding(p);
  }
  return out;
}
