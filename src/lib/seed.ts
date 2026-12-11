import {
  addDays,
  addMonths,
  currentMonth,
  dateInMonth,
  daysBetween,
  monthOf,
  pad,
  shiftMonth,
  todayISO,
} from "./format";
import { createOpsSeed } from "./seed-ops";
import type {
  DemoData,
  DocumentRecord,
  Payment,
  PaymentMethod,
  Property,
  Tenant,
  Unit,
} from "./types";

export const PROPERTY_COLORS = ["#1f6f5c", "#3b5bdb", "#b7791f", "#7c3aed", "#0e7490", "#be185d"];

/** Deterministic PRNG so every reset produces the same demo. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PROPERTIES: Property[] = [
  { id: "p1", name: "Al Khuwair Residence", area: "Al Khuwair", type: "Residential", address: "Way 3021, Building 118, Al Khuwair, Muscat", color: "#1f6f5c" },
  { id: "p2", name: "Ghubrah Apartments", area: "Al Ghubrah", type: "Residential", address: "Way 3734, North Ghubrah, Muscat", color: "#3b5bdb" },
  { id: "p3", name: "Qurum Commercial", area: "Qurum", type: "Commercial", address: "Al Qurum Street, Qurum, Muscat", color: "#b7791f" },
  { id: "p4", name: "Bausher Villas", area: "Bausher", type: "Villas", address: "Way 5512, Bausher Heights, Muscat", color: "#7c3aed" },
];

// [propertyId, label, bedrooms, rent, vacant?]
const UNIT_SPECS: [string, string, number, number, boolean?][] = [
  ["p1", "A-101", 2, 250], ["p1", "A-102", 1, 200], ["p1", "A-103", 1, 220, true], ["p1", "A-104", 2, 240],
  ["p1", "A-201", 2, 240], ["p1", "A-202", 1, 200], ["p1", "A-203", 2, 230], ["p1", "A-204", 2, 280],
  ["p1", "B-301", 3, 280], ["p1", "B-302", 2, 240], ["p1", "B-303", 2, 230], ["p1", "B-304", 1, 230],
  ["p1", "B-401", 3, 280], ["p1", "B-402", 2, 240], ["p1", "B-403", 2, 250], ["p1", "B-404", 3, 320, true],
  ["p2", "G-11", 1, 200], ["p2", "G-12", 2, 220], ["p2", "G-13", 2, 220], ["p2", "G-14", 1, 200], ["p2", "G-15", 3, 240],
  ["p2", "G-21", 1, 200], ["p2", "G-22", 2, 210], ["p2", "G-23", 2, 230, true], ["p2", "G-24", 2, 220], ["p2", "G-25", 3, 240],
  ["p3", "Shop 1", 0, 400, true], ["p3", "Shop 2", 0, 300], ["p3", "Shop 3", 0, 450],
  ["p4", "Villa 1", 5, 550], ["p4", "Villa 2", 4, 600], ["p4", "Villa 3", 4, 560],
];

export const unitIdFor = (label: string) => `u-${label.toLowerCase().replace(/\s+/g, "-")}`;

type Scenario = "paid" | "overdue" | "partialOverdue" | "partial" | "upcoming";

interface TenantSpec {
  unit: string;
  name: string;
  email: string;
  /** months ago the contract started (ignored when endIn is set) */
  start?: number;
  /** contract ends this many days from today */
  endIn?: number;
  /** contract length in months */
  len?: number;
  due: number;
  s?: Scenario;
  paid?: number;
  notes?: string;
  company?: boolean;
  lateLastMonth?: boolean;
}

const TENANT_SPECS: TenantSpec[] = [
  { unit: "A-101", name: "Ahmed Al Balushi", email: "ahmed.balushi@gmail.com", start: 4, due: 1 },
  { unit: "A-102", name: "Priya Nair", email: "priya.nair@outlook.com", start: 7, due: 1, notes: "Works at Royal Hospital. Prefers WhatsApp." },
  { unit: "A-104", name: "Salim Al Harthy", email: "salim.harthy@gmail.com", start: 2, due: 1 },
  { unit: "A-201", name: "Mohammed Al Farsi", email: "m.alfarsi@omantel.net.om", start: 6, due: 1 },
  { unit: "A-202", name: "Rahul Menon", email: "rahul.menon@gmail.com", start: 3, due: 1 },
  { unit: "A-203", name: "Aisha Al Kindi", email: "aisha.kindi@gmail.com", start: 5, due: 1 },
  { unit: "A-204", name: "Sara Al Hinai", email: "sara.hinai@gmail.com", endIn: 27, due: 1, s: "overdue", lateLastMonth: true, notes: "Asked about renewal terms. Follow up before month end." },
  { unit: "B-301", name: "Hamed Al Busaidi", email: "hamed.busaidi@gmail.com", start: 8, due: 1 },
  { unit: "B-302", name: "Yousuf Al Lawati", email: "yousuf.lawati@outlook.com", endIn: 86, due: 10, s: "upcoming" },
  { unit: "B-303", name: "Omar Khan", email: "omar.khan@yahoo.com", start: 1, due: 1 },
  { unit: "B-304", name: "Noor Al Zadjali", email: "noor.zadjali@gmail.com", start: 6, due: 1 },
  { unit: "B-401", name: "Khalfan Al Maamari", email: "khalfan.maamari@gmail.com", start: 3, due: 1 },
  { unit: "B-402", name: "Anil Kumar", email: "anil.kumar@gmail.com", start: 5, due: 1, notes: "Pays by cheque, collects post-dated cheques quarterly." },
  { unit: "B-403", name: "Laila Al Shukaili", email: "laila.shukaili@gmail.com", start: 2, due: 1 },
  { unit: "G-11", name: "Imran Siddiqui", email: "imran.siddiqui@gmail.com", start: 3, due: 20, s: "upcoming" },
  { unit: "G-12", name: "Maryam Al Siyabi", email: "maryam.siyabi@gmail.com", start: 7, due: 1, s: "overdue" },
  { unit: "G-13", name: "Badr Al Saadi", email: "badr.saadi@gmail.com", start: 4, due: 1 },
  { unit: "G-14", name: "Joseph D'Souza", email: "joseph.dsouza@outlook.com", start: 8, due: 1 },
  { unit: "G-15", name: "Huda Al Riyami", email: "huda.riyami@gmail.com", start: 2, due: 1 },
  { unit: "G-21", name: "Tariq Al Amri", email: "tariq.amri@gmail.com", start: 5, due: 1 },
  { unit: "G-22", name: "Ravi Shankar", email: "ravi.shankar@gmail.com", start: 6, due: 1 },
  { unit: "G-24", name: "Zainab Al Mukhaini", email: "zainab.mukhaini@gmail.com", start: 1, due: 1 },
  { unit: "G-25", name: "Faisal Al Jabri", email: "faisal.jabri@gmail.com", start: 4, due: 1 },
  { unit: "Shop 2", name: "Nasser Al Habsi", email: "nasser.habsi@gmail.com", start: 10, len: 24, due: 1, notes: "Runs a coffee shop. Signage approved by municipality." },
  { unit: "Shop 3", name: "Rashid Trading LLC", email: "accounts@rashidtrading.om", endIn: 42, due: 1, s: "partialOverdue", paid: 300, company: true, notes: "Contact: Rashid Al Wahaibi (Managing Director). Balance promised next week." },
  { unit: "Villa 1", name: "David Thompson", email: "david.thompson@gmail.com", start: 14, len: 24, due: 5 },
  { unit: "Villa 2", name: "Fatma Al Rawahi", email: "fatma.rawahi@gmail.com", start: 5, due: 5 },
  { unit: "Villa 3", name: "Ali Al Mahrouqi", email: "ali.mahrouqi@gmail.com", start: 9, len: 24, due: 15, s: "partial", paid: 300 },
];

export const DEFAULT_PROFILE = {
  name: "Khalid",
  company: "Al Wadi Properties LLC",
  email: "demo@rentdesk.app",
  phone: "+968 9123 4567",
};

export function createSeed(): DemoData {
  const rand = mulberry32(968);
  const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
  const today = todayISO();
  const thisMonth = currentMonth();
  const todayDay = Number(today.slice(8, 10));

  const units: Unit[] = UNIT_SPECS.map(([propertyId, label, bedrooms, rent, vacant]) => ({
    id: unitIdFor(label),
    propertyId,
    label,
    bedrooms,
    monthlyRent: rent,
    status: vacant ? "Vacant" : "Occupied",
  }));

  const tenants: Tenant[] = [];
  const payments: Payment[] = [];
  const documents: DocumentRecord[] = [];

  const methodFor = (): PaymentMethod => {
    const r = rand();
    return r < 0.6 ? "Bank transfer" : r < 0.82 ? "Cash" : "Cheque";
  };
  const refFor = (m: PaymentMethod) =>
    m === "Bank transfer" ? `BT-${int(100000, 999999)}` : m === "Cheque" ? `CHQ-${int(10000, 99999)}` : `RCPT-${int(1000, 9999)}`;

  TENANT_SPECS.forEach((spec, i) => {
    const id = `t${pad(i + 1)}`;
    const unit = units.find((u) => u.label === spec.unit)!;
    const len = spec.len ?? 12;
    let contractStart: string;
    let contractEnd: string;
    if (spec.endIn != null) {
      contractEnd = addDays(today, spec.endIn);
      contractStart = addDays(addMonths(contractEnd, -len), 1);
    } else {
      contractStart = dateInMonth(shiftMonth(thisMonth, -(spec.start ?? 3)), spec.due);
      contractEnd = addDays(addMonths(contractStart, len), -1);
    }

    tenants.push({
      id,
      name: spec.name,
      phone: `+968 9${int(100, 999)} ${int(1000, 9999)}`,
      email: spec.email,
      nationalId: `••••${int(1000, 9999)}`,
      unitId: unit.id,
      contractStart,
      contractEnd,
      monthlyRent: unit.monthlyRent,
      deposit: unit.monthlyRent,
      notes: spec.notes ?? "",
      active: true,
    });

    // Payments: current month and previous five
    for (let k = 5; k >= 0; k--) {
      const month = shiftMonth(thisMonth, -k);
      const monthEnd = dateInMonth(month, 31);
      if (monthEnd < contractStart) continue;
      let dueDate = dateInMonth(month, spec.due);
      if (dueDate < contractStart) dueDate = contractStart;
      const amountDue = unit.monthlyRent;
      let amountPaid = amountDue;
      let paidDate: string | null;
      let method: PaymentMethod | null = methodFor();

      if (k > 0) {
        paidDate = addDays(dueDate, spec.lateLastMonth && k === 1 ? 9 : int(-3, 2));
      } else {
        const s = spec.s ?? "paid";
        if (s === "upcoming" || s === "partial") {
          dueDate = dateInMonth(month, Math.max(spec.due, todayDay + (s === "partial" ? 3 : 2)));
          if (dueDate < today) dueDate = today;
        }
        if (s === "paid") {
          const pd = addDays(dueDate, int(-3, 1));
          paidDate = pd > today ? today : pd;
        } else if (s === "overdue" || s === "upcoming") {
          amountPaid = 0;
          paidDate = null;
          method = null;
        } else {
          amountPaid = spec.paid ?? Math.round(amountDue / 2);
          const pd = s === "partial" ? addDays(today, -1) : addDays(dueDate, 1);
          paidDate = pd > today ? today : pd < `${month}-01` ? `${month}-01` : pd;
        }
      }
      payments.push({
        id: `pay-${id}-${month}`,
        tenantId: id,
        unitId: unit.id,
        month,
        amountDue,
        amountPaid,
        dueDate,
        paidDate,
        method,
        reference: method ? refFor(method) : "",
      });
    }

    // Documents
    const slug = spec.name.replace(/[^A-Za-z ]/g, "").replace(/\s+/g, "_");
    const label = spec.unit.replace(/\s+/g, "");
    const signed = addDays(contractStart, -int(2, 6));
    const docs: Omit<DocumentRecord, "id">[] = [
      { tenantId: id, type: "Lease contract", fileName: `Lease_${label}_${contractStart.slice(0, 4)}.pdf`, uploadedAt: signed, size: int(180, 460) * 1024 },
      spec.company
        ? { tenantId: id, type: "ID copy", fileName: "Commercial_Registration_Rashid_Trading.pdf", uploadedAt: signed, size: int(250, 600) * 1024 }
        : { tenantId: id, type: "ID copy", fileName: `${slug}_ID_card.jpg`, uploadedAt: signed, size: int(350, 1400) * 1024 },
    ];
    if (rand() < 0.55) docs.push({ tenantId: id, type: "Receipt", fileName: `Deposit_receipt_${label}.pdf`, uploadedAt: addDays(signed, 1), size: int(60, 140) * 1024 });
    if (rand() < 0.3) docs.push({ tenantId: id, type: "Other", fileName: `Municipality_tenancy_registration_${label}.pdf`, uploadedAt: addDays(contractStart, int(3, 12)), size: int(120, 320) * 1024 });
    docs.forEach((d, j) => {
      // never in the future
      const uploadedAt = daysBetween(d.uploadedAt, today) < 0 ? today : d.uploadedAt;
      documents.push({ ...d, uploadedAt, id: `doc-${id}-${j + 1}` });
    });
  });

  return {
    properties: PROPERTIES.map((p) => ({ ...p })),
    units,
    tenants,
    payments,
    documents,
    ...createOpsSeed(today),
    profile: { ...DEFAULT_PROFILE },
    seededMonth: monthOf(today),
  };
}
