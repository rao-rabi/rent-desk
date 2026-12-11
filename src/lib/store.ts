import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { createSeed, PROPERTY_COLORS } from "./seed";
import { currentMonth, dateInMonth, monthOf, todayISO, uid } from "./format";
import type {
  DemoData,
  DocumentType,
  Expense,
  InventoryItem,
  MaintenanceRequest,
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
  addExpense: (e: Omit<Expense, "id">) => void;
  deleteExpense: (id: string) => void;
  addMaintenance: (m: Pick<MaintenanceRequest, "propertyId" | "unitId" | "title" | "description" | "category" | "priority">) => void;
  startMaintenance: (id: string, assignedTo: string) => void;
  resolveMaintenance: (id: string, cost: number) => void;
  deleteMaintenance: (id: string) => void;
  saveInventory: (item: Omit<InventoryItem, "id">, id?: string) => void;
  setInventoryQuantity: (id: string, quantity: number) => void;
  deleteInventory: (id: string) => void;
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
          expenses: s.expenses.filter((e) => e.propertyId !== id),
          maintenance: s.maintenance.filter((m) => m.propertyId !== id),
          inventory: s.inventory.filter((i) => i.propertyId !== id),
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

      deleteUnit: (unitId) =>
        set((s) => {
          const detach = <T extends { unitId: string | null }>(x: T): T => (x.unitId === unitId ? { ...x, unitId: null } : x);
          return {
            units: s.units.filter((u) => u.id !== unitId),
            expenses: s.expenses.map(detach),
            maintenance: s.maintenance.map(detach),
            inventory: s.inventory.map(detach),
          };
        }),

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

      addExpense: (e) => set((s) => ({ expenses: [{ ...e, id: uid("exp") }, ...s.expenses] })),

      deleteExpense: (id) => set((s) => ({ expenses: s.expenses.filter((e) => e.id !== id) })),

      addMaintenance: (m) =>
        set((s) => ({
          maintenance: [{ ...m, id: uid("mnt"), status: "Open", reportedAt: todayISO(), resolvedAt: null, assignedTo: "", cost: 0 }, ...s.maintenance],
        })),

      startMaintenance: (id, assignedTo) =>
        set((s) => ({ maintenance: s.maintenance.map((m) => (m.id === id ? { ...m, status: "In progress", assignedTo } : m)) })),

      // Finishing a job with a cost also records the expense.
      resolveMaintenance: (id, cost) =>
        set((s) => {
          const m = s.maintenance.find((x) => x.id === id);
          if (!m) return {};
          const date = todayISO();
          return {
            maintenance: s.maintenance.map((x) => (x.id === id ? { ...x, status: "Resolved", resolvedAt: date, cost } : x)),
            expenses:
              cost > 0
                ? [
                    { id: uid("exp"), propertyId: m.propertyId, unitId: m.unitId, category: "Maintenance", description: m.title, vendor: m.assignedTo, amount: cost, date, method: "Cash" },
                    ...s.expenses,
                  ]
                : s.expenses,
          };
        }),

      deleteMaintenance: (id) => set((s) => ({ maintenance: s.maintenance.filter((m) => m.id !== id) })),

      saveInventory: (item, id) =>
        set((s) => ({
          inventory: id ? s.inventory.map((i) => (i.id === id ? { ...item, id } : i)) : [{ ...item, id: uid("inv") }, ...s.inventory],
        })),

      setInventoryQuantity: (id, quantity) =>
        set((s) => ({ inventory: s.inventory.map((i) => (i.id === id ? { ...i, quantity: Math.max(0, quantity) } : i)) })),

      deleteInventory: (id) => set((s) => ({ inventory: s.inventory.filter((i) => i.id !== id) })),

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
        expenses: s.expenses,
        maintenance: s.maintenance,
        inventory: s.inventory,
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

