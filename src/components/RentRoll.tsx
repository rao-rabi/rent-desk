"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { paymentStatus } from "@/lib/selectors";
import { currentMonth, formatMonthShort, formatOMR, shiftMonth, todayISO } from "@/lib/format";
import { Card, EmptyState, StatusChip } from "./ui";

/** Every active tenant against the last six months of rent. */
export function RentRoll() {
  const tenants = useStore((s) => s.tenants);
  const units = useStore((s) => s.units);
  const payments = useStore((s) => s.payments);
  const today = todayISO();
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(currentMonth(), i - 5));
  const active = tenants.filter((t) => t.active);

  return (
    <Card title="Rent roll, last 6 months">
      {active.length === 0 ? (
        <EmptyState icon="wallet" title="No active tenants" />
      ) : (
        <div className="-mx-[18px] overflow-x-auto px-[18px]" tabIndex={0} role="region" aria-label="Rent roll table">
          <table className="w-full min-w-[760px] border-collapse text-[13px]">
            <thead>
              <tr>
                {["Tenant", "Rent", ...months.map(formatMonthShort)].map((h) => (
                  <th key={h} scope="col" className="border-b border-line px-1.5 py-2 text-left text-xs font-semibold text-muted">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {active.map((t) => (
                <tr key={t.id} className="border-b border-line last:border-b-0">
                  <td className="px-1.5 py-2.5">
                    <Link href={`/tenants/${t.id}`} className="rounded font-semibold hover:text-brand hover:underline">
                      {t.name}
                    </Link>
                    <span className="block text-xs text-muted">{units.find((u) => u.id === t.unitId)?.label}</span>
                  </td>
                  <td className="tabular whitespace-nowrap px-1.5">{formatOMR(t.monthlyRent)}</td>
                  {months.map((m) => {
                    const p = payments.find((x) => x.tenantId === t.id && x.month === m);
                    return (
                      <td key={m} className="px-1.5">
                        {p ? <StatusChip status={paymentStatus(p, today)} /> : <span className="text-muted">—</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
