"use client";

import { StatusChip } from "./ui";
import { formatNumber, todayISO } from "@/lib/format";
import { paymentStatus } from "@/lib/selectors";
import type { Payment } from "@/lib/types";

export function PaymentChip({ p, compact = false }: { p: Payment; compact?: boolean }) {
  const status = paymentStatus(p, todayISO());
  if (!compact && p.amountPaid > 0 && p.amountPaid < p.amountDue) {
    return (
      <StatusChip status={status}>
        {status} · {formatNumber(p.amountPaid)} paid
      </StatusChip>
    );
  }
  return <StatusChip status={status} />;
}
