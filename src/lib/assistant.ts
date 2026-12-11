import { currentMonth, daysBetween, formatDate, formatMonth, formatOMR, monthOf, todayISO } from "./format";
import { dashboardKpis, expensesByCategory, expiringContracts, isLowStock, monthlyCashflow, outstanding, paymentStatus, propertyStats } from "./selectors";
import type { DemoData, Tenant } from "./types";

/*
 * Rule-based stand-in for an AI assistant. It matches keywords in the question
 * and answers from the demo data in the browser; no AI service is involved.
 */

export interface Answer {
  text: string;
  items?: { label: string; note?: string; value?: string; href?: string }[];
  draft?: { to: string; english: string; arabic: string };
  link?: { href: string; label: string };
}

export const SUGGESTIONS = [
  "Who is overdue this month?",
  "Draft a rent reminder",
  "Summarise this month",
  "Which contracts end soon?",
  "Where is my money going?",
  "Which units are vacant?",
  "What maintenance is urgent?",
  "What do I need to restock?",
];

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function owedBy(data: DemoData, t: Tenant, overdueOnly: boolean) {
  return data.payments.filter((p) => p.tenantId === t.id && (!overdueOnly || paymentStatus(p) === "Overdue")).reduce((s, p) => s + outstanding(p), 0);
}

function overdueTenants(data: DemoData) {
  return data.tenants
    .map((t) => ({ t, owed: owedBy(data, t, true) }))
    .filter((x) => x.owed > 0)
    .sort((a, b) => b.owed - a.owed);
}

export function answer(question: string, data: DemoData): Answer {
  const q = question.toLowerCase();
  const has = (...words: string[]) => words.some((w) => new RegExp(`\\b${w}`).test(q));
  const unit = (id: string | null) => data.units.find((u) => u.id === id);
  const label = (t: Tenant) => unit(t.unitId)?.label ?? "—";

  // A tenant counts as named by full name, unit label, or a name word only they have.
  const names = (t: Tenant) => t.name.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
  const active = data.tenants.filter((t) => t.active);
  const words: string[] = q.match(/[a-z']+/g) ?? [];
  const full = data.tenants.find((t) => q.includes(t.name.toLowerCase()));
  const partial = active.filter((t) => names(t).some((w) => words.includes(w)));
  const tenant = full ?? active.find((t) => new RegExp(`\\b${label(t).toLowerCase()}\\b`).test(q)) ?? (partial.length === 1 ? partial[0] : undefined);
  const property = data.properties.find((p) => q.includes(p.name.toLowerCase()));

  if (has("draft", "remind", "write", "message", "letter")) {
    const target = tenant ?? overdueTenants(data)[0]?.t;
    const owed = target ? owedBy(data, target, !tenant) : 0;
    if (!target || owed === 0) return { text: target ? `${target.name} has nothing outstanding, so no reminder is needed.` : "Nobody is overdue, so there is no reminder to send." };
    return {
      text: `Here is a reminder for ${target.name} (${label(target)}), who owes ${formatOMR(owed)}.`,
      draft: {
        to: target.name,
        english: `Dear ${target.name},\n\nThis is a friendly reminder that ${formatOMR(owed)} in rent for ${label(target)} is outstanding. Please arrange payment at your earliest convenience. If you have already paid, please ignore this message.\n\nThank you,\n${data.profile.company}`,
        arabic: `تحية طيبة ${target.name}،\n\nنود تذكيركم بأن مبلغ الإيجار المستحق عن الوحدة ${label(target)} وقدره ${owed} ر.ع. لم يُسدد بعد. نرجو التكرم بالسداد في أقرب وقت ممكن. إذا كنتم قد سددتم المبلغ فيرجى تجاهل هذه الرسالة.\n\nشكراً لتعاونكم،\n${data.profile.company}`,
      },
    };
  }

  if (tenant) {
    const owed = owedBy(data, tenant, false);
    const days = daysBetween(todayISO(), tenant.contractEnd);
    return {
      text: `${tenant.name} rents ${label(tenant)} for ${formatOMR(tenant.monthlyRent)} a month. ${owed ? `${formatOMR(owed)} is unpaid.` : "Rent is fully paid."} The contract ${days >= 0 ? `ends on ${formatDate(tenant.contractEnd)}, ${plural(days, "day")} from now` : `ended on ${formatDate(tenant.contractEnd)}`}.`,
      link: { href: `/tenants/${tenant.id}`, label: "Open tenant" },
    };
  }

  if (has("overdue", "late", "owe", "unpaid", "outstanding")) {
    const list = overdueTenants(data);
    if (!list.length) return { text: "Good news: nobody is overdue." };
    return {
      text: `${plural(list.length, "tenant is", "tenants are")} overdue, owing ${formatOMR(list.reduce((s, x) => s + x.owed, 0))} in total. I would start with ${list[0].t.name}, who owes the most.`,
      items: list.map(({ t, owed }) => ({ label: t.name, note: label(t), value: formatOMR(owed), href: `/tenants/${t.id}` })),
      link: { href: "/rents", label: "Open rents" },
    };
  }

  if (has("contract", "lease", "expir", "renew", "ending", "end soon")) {
    const list = expiringContracts(data.tenants);
    if (!list.length) return { text: "No contracts end in the next 90 days.", link: { href: "/contracts", label: "Open contracts" } };
    return {
      text: `${plural(list.length, "contract ends", "contracts end")} in the next 90 days, worth ${formatOMR(list.reduce((s, x) => s + x.tenant.monthlyRent, 0))} a month. Contact ${list[0].tenant.name} first.`,
      items: list.map(({ tenant: t, days }) => ({ label: t.name, note: `${label(t)} · ends ${formatDate(t.contractEnd)}`, value: plural(days, "day"), href: `/tenants/${t.id}` })),
      link: { href: "/contracts", label: "Open contracts" },
    };
  }

  if (has("maintenance", "repair", "broken", "fix", "urgent", "job")) {
    const open = data.maintenance.filter((m) => m.status !== "Resolved");
    const urgent = open.filter((m) => m.priority === "Urgent");
    const list = urgent.length ? urgent : open;
    return {
      text: open.length ? `${plural(open.length, "job is", "jobs are")} open and ${urgent.length} of them ${urgent.length === 1 ? "is" : "are"} urgent.` : "There are no open maintenance jobs.",
      items: list.slice(0, 5).map((m) => ({ label: m.title, note: m.unitId ? unit(m.unitId)?.label : "Common area", value: m.status, href: "/maintenance" })),
      link: { href: "/maintenance", label: "Open maintenance" },
    };
  }

  if (has("stock", "restock", "inventory", "supplies", "buy", "order")) {
    const low = data.inventory.filter(isLowStock);
    const cost = low.reduce((s, i) => s + (i.minQuantity - i.quantity) * i.unitCost, 0);
    return {
      text: low.length ? `${plural(low.length, "item is", "items are")} below minimum. Restocking would cost about ${formatOMR(Math.round(cost))}.` : "Everything is above its minimum stock level.",
      items: low.map((i) => ({ label: i.name, note: data.properties.find((p) => p.id === i.propertyId)?.name, value: `${i.quantity} of ${i.minQuantity}`, href: "/inventory" })),
      link: { href: "/inventory", label: "Open inventory" },
    };
  }

  if (has("vacan", "empty", "available", "occupan")) {
    const vacant = data.units.filter((u) => u.status === "Vacant");
    const k = dashboardKpis(data);
    return {
      text: vacant.length ? `${plural(vacant.length, "unit is", "units are")} vacant, costing you ${formatOMR(vacant.reduce((s, u) => s + u.monthlyRent, 0))} a month in lost rent. Occupancy is ${k.occupancy}%.` : `Every unit is let. Occupancy is ${k.occupancy}%.`,
      items: vacant.map((u) => ({ label: u.label, note: data.properties.find((p) => p.id === u.propertyId)?.name, value: formatOMR(u.monthlyRent), href: "/units" })),
      link: { href: "/units", label: "Open units" },
    };
  }

  if (has("expense", "spend", "spent", "cost", "money going")) {
    const cash = monthlyCashflow(data);
    const cats = expensesByCategory(data.expenses.filter((e) => monthOf(e.date) >= cash[0].month));
    const total = cats.reduce((s, c) => s + c.amount, 0);
    if (!total) return { text: "No expenses have been recorded in the last 6 months." };
    return {
      text: `You spent ${formatOMR(total)} in the last 6 months. The largest share is ${cats[0].category.toLowerCase()}, at ${Math.round((cats[0].amount / total) * 100)}%.`,
      items: cats.slice(0, 5).map((c) => ({ label: c.category, value: formatOMR(c.amount), href: "/expenses" })),
      link: { href: "/expenses", label: "Open expenses" },
    };
  }

  if (property) {
    const s = propertyStats(data, property.id);
    const spent = data.expenses.filter((e) => e.propertyId === property.id && monthOf(e.date) === currentMonth()).reduce((x, e) => x + e.amount, 0);
    return {
      text: `${property.name} has ${s.occupied} of ${s.total} units occupied (${s.pct}%), bringing in ${formatOMR(s.rentRoll)} a month. You have spent ${formatOMR(spent)} on it this month.`,
      link: { href: `/properties/${property.id}`, label: "Open property" },
    };
  }

  if (has("summar", "overview", "month", "income", "profit", "net", "rent", "collect", "how are")) {
    const k = dashboardKpis(data);
    const now = monthlyCashflow(data).at(-1)!;
    return {
      text: `In ${formatMonth(currentMonth())} you have collected ${formatOMR(k.collected)} of ${formatOMR(k.due)} (${k.collectedPct}%). After ${formatOMR(now.spent)} of expenses, net income so far is ${formatOMR(now.net)}.`,
      items: [
        { label: "Overdue rent", value: formatOMR(k.overdueAmount), href: "/rents" },
        { label: "Occupancy", value: `${k.occupancy}%`, href: "/units" },
        { label: "Contracts ending in 90 days", value: String(expiringContracts(data.tenants).length), href: "/contracts" },
        { label: "Open maintenance jobs", value: String(data.maintenance.filter((m) => m.status !== "Resolved").length), href: "/maintenance" },
      ],
      link: { href: "/dashboard", label: "Open dashboard" },
    };
  }

  return { text: "I can't answer that in this demo. Try asking about rent, contracts, vacancies, expenses, maintenance or stock, or name a tenant or property." };
}
