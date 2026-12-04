import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { createSeed, PROPERTY_COLORS } from "./seed";
import { currentMonth, dateInMonth, monthOf, todayISO, uid } from "./format";
import type {
  DemoData,
  DocumentType,
  PaymentMethod,
  Profile,
  PropertyType,
  Tenant,
} from "./types";

export interface NewTenantInput {
  name: string;
  phone: string;
  email: string;
  nationalId: string;
  unitId: string;
  contractStart: string;
  contractEnd: string;
  monthlyRent: number;
  deposit: number;
  notes: string;
}

export interface RecordPaymentInput {
  tenantId: string;
  month: string;
  amount: number;
  date: string;
  method: PaymentMethod;
  reference: string;
}

interface Actions {
  addProperty: (p: { name: string; area: string; type: PropertyType; address: string }) => string;
  deleteProperty: (id: string) => void;
  addUnit: (u: { propertyId: string; label: string; bedrooms: number; monthlyRent: number }) => string;
  updateUnitRent: (unitId: string, rent: number) => void;
  deleteUnit: (unitId: string) => void;
  addTenant: (t: NewTenantInput) => string;
  endContract: (tenantId: string) => void;
  renewContract: (tenantId: string, newEnd: string, newRent: number) => void;
  recordPayment: (p: RecordPaymentInput) => void;
  addDocument: (d: { tenantId: string; type: DocumentType; fileName: string; size: number }) => void;
  deleteDocument: (id: string) => void;
  updateProfile: (p: Profile) => void;
  resetDemo: () => void;
}

export type StoreState = DemoData & Actions;

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

/** The day of month a tenant's rent is normally due. */
function dueDayOf(t: Tenant, payments: DemoData["payments"]): number {
  const last = payments.filter((p) => p.tenantId === t.id).sort((a, b) => b.month.localeCompare(a.month))[0];
  const day = Number((last?.dueDate ?? t.contractStart).slice(8, 10));
  return Math.min(day, 28);
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      ...createSeed(),

      addProperty: (p) => {
        const id = uid("p");
        const color = PROPERTY_COLORS[get().properties.length % PROPERTY_COLORS.length];
        set((s) => ({ properties: [...s.properties, { ...p, id, color }] }));
        return id;
      },

      deleteProperty: (id) =>
        set((s) => ({
          properties: s.properties.filter((p) => p.id !== id),
          units: s.units.filter((u) => u.propertyId !== id),
        })),

      addUnit: (u) => {
        const id = uid("u");
        set((s) => ({ units: [...s.units, { ...u, id, status: "Vacant" }] }));
        return id;
      },

      updateUnitRent: (unitId, rent) =>
        set((s) => ({
          units: s.units.map((u) => (u.id === unitId ? { ...u, monthlyRent: rent } : u)),
          tenants: s.tenants.map((t) => (t.unitId === unitId && t.active ? { ...t, monthlyRent: rent } : t)),
        })),

      deleteUnit: (unitId) => set((s) => ({ units: s.units.filter((u) => u.id !== unitId) })),

      addTenant: (input) => {
        const id = uid("t");
        const today = todayISO();
        const month = currentMonth();
        let dueDate = input.contractStart > today ? input.contractStart : today;
        const monthEnd = dateInMonth(month, 31);
        if (dueDate > monthEnd) dueDate = monthEnd;
        set((s) => ({
          tenants: [...s.tenants, { ...input, id, active: true }],
          units: s.units.map((u) => (u.id === input.unitId ? { ...u, status: "Occupied" } : u)),
          payments: [
            ...s.payments,
            {
              id: uid("pay"),
              tenantId: id,
              unitId: input.unitId,
              month,
              amountDue: input.monthlyRent,
              amountPaid: 0,
              dueDate,
              paidDate: null,
              method: null,
              reference: "",
            },
          ],
        }));
        return id;
      },

      endContract: (tenantId) => {
        const today = todayISO();
        set((s) => {
          const t = s.tenants.find((x) => x.id === tenantId);
          if (!t) return {};
          return {
            tenants: s.tenants.map((x) =>
              x.id === tenantId ? { ...x, active: false, contractEnd: x.contractEnd < today ? x.contractEnd : today } : x,
            ),
            units: s.units.map((u) => (u.id === t.unitId ? { ...u, status: "Vacant" } : u)),
          };
        });
      },

      renewContract: (tenantId, newEnd, newRent) =>
        set((s) => {
          const t = s.tenants.find((x) => x.id === tenantId);
          return {
            tenants: s.tenants.map((x) => (x.id === tenantId ? { ...x, contractEnd: newEnd, monthlyRent: newRent } : x)),
            units: t ? s.units.map((u) => (u.id === t.unitId ? { ...u, monthlyRent: newRent } : u)) : s.units,
          };
        }),

      recordPayment: ({ tenantId, month, amount, date, method, reference }) =>
        set((s) => {
          const existing = s.payments.find((p) => p.tenantId === tenantId && p.month === month);
          if (existing) {
            return {
              payments: s.payments.map((p) =>
                p.id === existing.id
                  ? { ...p, amountPaid: Math.round((p.amountPaid + amount) * 1000) / 1000, paidDate: date, method, reference }
                  : p,
              ),
            };
          }
          const t = s.tenants.find((x) => x.id === tenantId);
          if (!t) return {};
          return {
            payments: [
              ...s.payments,
              {
                id: uid("pay"),
                tenantId,
                unitId: t.unitId,
                month,
                amountDue: t.monthlyRent,
                amountPaid: amount,
                dueDate: dateInMonth(month, dueDayOf(t, s.payments)),
                paidDate: date,
                method,
                reference,
              },
            ],
          };
        }),

      addDocument: (d) =>
        set((s) => ({ documents: [{ ...d, id: uid("doc"), uploadedAt: todayISO() }, ...s.documents] })),

      deleteDocument: (id) => set((s) => ({ documents: s.documents.filter((d) => d.id !== id) })),

      updateProfile: (profile) => set({ profile }),

      resetDemo: () => set(createSeed()),
    }),
    {
      name: "rentdesk-demo-v1",
      version: 1,
      storage: createJSONStorage(() => (typeof window === "undefined" ? noopStorage : window.localStorage)),
      partialize: (s) => ({
        properties: s.properties,
        units: s.units,
        tenants: s.tenants,
        payments: s.payments,
        documents: s.documents,
        profile: s.profile,
        seededMonth: s.seededMonth,
      }),
      // Keep the demo fresh: data saved in an earlier month is regenerated.
      onRehydrateStorage: () => (state) => {
        if (state && state.seededMonth !== monthOf(todayISO())) state.resetDemo();
      },
    },
  ),
);

