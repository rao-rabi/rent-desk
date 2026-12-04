import { currentMonth, daysBetween, todayISO } from "./format";
import type { DemoData, Payment, PaymentStatus, Tenant, Unit } from "./types";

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
