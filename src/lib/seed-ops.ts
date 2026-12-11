import { addDays, dateInMonth, monthOf, shiftMonth } from "./format";
import type { Expense, ExpenseCategory, InventoryItem, MaintenanceRequest } from "./types";

const unitId = (label: string) => `u-${label.toLowerCase().replace(/\s+/g, "-")}`;

// [propertyId, day, category, description, vendor, amount, varies month to month?]
const RECURRING: [string, number, ExpenseCategory, string, string, number, boolean?][] = [
  ["p1", 1, "Salaries", "Security guard salary", "Staff payroll", 180],
  ["p2", 1, "Salaries", "Caretaker salary", "Staff payroll", 140],
  ["p1", 3, "Cleaning", "Monthly cleaning contract", "Bright Day Cleaning", 90],
  ["p2", 3, "Cleaning", "Monthly cleaning contract", "Bright Day Cleaning", 60],
  ["p3", 3, "Cleaning", "Shopfront cleaning", "Bright Day Cleaning", 40],
  ["p4", 4, "Cleaning", "Garden upkeep", "Green Palm Landscaping", 70],
  ["p1", 8, "Utilities", "Common area electricity and water", "Utility bill", 125, true],
  ["p2", 8, "Utilities", "Common area electricity and water", "Utility bill", 80, true],
  ["p3", 8, "Utilities", "Common area electricity", "Utility bill", 45, true],
];

// [months ago, propertyId, day, category, description, vendor, amount]
const ONE_OFF: [number, string, number, ExpenseCategory, string, string, number][] = [
  [5, "p1", 12, "Insurance", "Annual building insurance", "Gulf Shield Insurance", 420],
  [4, "p2", 14, "Insurance", "Annual building insurance", "Gulf Shield Insurance", 290],
  [4, "p1", 20, "Maintenance", "AC servicing before summer peak", "CoolTech Services", 240],
  [3, "p3", 10, "Government fees", "Municipality licence renewal", "Muscat Municipality", 150],
  [2, "p1", 18, "Maintenance", "Repainting A-103 between tenants", "Al Bayan Painting", 310],
  [1, "p1", 11, "Maintenance", "Quarterly lift servicing", "Muscat Lift Services", 280],
  [1, "p4", 22, "Government fees", "Tenancy registration fees", "Muscat Municipality", 85],
  [0, "p1", 2, "Supplies", "Light bulbs and cleaning supplies", "Ruwi Hardware", 48],
];

const SEASON = [12, -6, 4, 18, 25, 20];

interface Job {
  unit?: string;
  propertyId: string;
  title: string;
  category: MaintenanceRequest["category"];
  priority: MaintenanceRequest["priority"];
  status: MaintenanceRequest["status"];
  ago: number;
  doneAgo?: number;
  assignedTo?: string;
  cost?: number;
  description: string;
}

const JOBS: Job[] = [
  { unit: "Shop 2", propertyId: "p3", title: "Front shutter stuck half open", category: "Structural", priority: "Urgent", status: "Open", ago: 0, description: "Tenant cannot lock the shop at night." },
  { unit: "A-204", propertyId: "p1", title: "AC not cooling in main bedroom", category: "AC", priority: "High", status: "Open", ago: 2, description: "Runs but blows warm air. Tenant is home after 5 pm." },
  { unit: "Villa 1", propertyId: "p4", title: "Garden irrigation pipe leaking", category: "Plumbing", priority: "Medium", status: "Open", ago: 1, description: "Water pooling near the parking area." },
  { propertyId: "p1", title: "Lift door sensor fault", category: "Electrical", priority: "Urgent", status: "In progress", ago: 3, assignedTo: "Muscat Lift Services", description: "Doors reopen several times before closing. Part ordered." },
  { unit: "G-15", propertyId: "p2", title: "Kitchen sink leaking", category: "Plumbing", priority: "High", status: "In progress", ago: 4, assignedTo: "Al Noor Plumbing", description: "Leak under the sink cabinet." },
  { unit: "B-401", propertyId: "p1", title: "Water heater not working", category: "Appliance", priority: "Medium", status: "In progress", ago: 6, assignedTo: "CoolTech Services", description: "Heating element needs replacing." },
  { unit: "G-22", propertyId: "p2", title: "Bathroom exhaust fan noisy", category: "Electrical", priority: "Low", status: "Resolved", ago: 16, doneAgo: 11, assignedTo: "Ruwi Electrical", cost: 18, description: "Fan replaced." },
  { unit: "A-102", propertyId: "p1", title: "Power socket sparking", category: "Electrical", priority: "Urgent", status: "Resolved", ago: 25, doneAgo: 24, assignedTo: "Ruwi Electrical", cost: 25, description: "Socket and wiring replaced the same day." },
  { unit: "Villa 3", propertyId: "p4", title: "AC compressor replacement", category: "AC", priority: "High", status: "Resolved", ago: 48, doneAgo: 43, assignedTo: "CoolTech Services", cost: 165, description: "New compressor with 12-month warranty." },
  { propertyId: "p2", title: "Rooftop water pump failure", category: "Plumbing", priority: "Urgent", status: "Resolved", ago: 75, doneAgo: 74, assignedTo: "Al Noor Plumbing", cost: 140, description: "Pump motor replaced." },
];

// [name, category, propertyId, unit, quantity, minimum, unit cost, condition]
const ITEMS: [string, InventoryItem["category"], string, string | null, number, number, number, InventoryItem["condition"]][] = [
  ["LED bulbs 12W", "Spare parts", "p1", null, 8, 20, 1.2, "New"],
  ["AC filters", "Spare parts", "p1", null, 24, 10, 3.5, "New"],
  ["Water heater 50 L", "Appliances", "p1", null, 1, 2, 38, "New"],
  ["Fire extinguishers", "Safety", "p1", null, 12, 10, 14, "Good"],
  ["Mixer taps", "Spare parts", "p2", null, 6, 4, 9.5, "New"],
  ["Smoke detectors", "Safety", "p2", null, 3, 6, 7, "New"],
  ["Door locks", "Spare parts", "p2", null, 5, 3, 11, "New"],
  ["Security cameras", "Safety", "p3", null, 6, 0, 32, "Good"],
  ["Garden tools set", "Spare parts", "p4", null, 2, 1, 25, "Fair"],
  ["Split AC 1.5 ton", "Appliances", "p1", "A-103", 2, 0, 145, "Good"],
  ["Washing machine", "Appliances", "p1", "A-103", 1, 0, 110, "Fair"],
  ["Refrigerator", "Appliances", "p1", "B-404", 1, 0, 130, "Good"],
  ["Cooker hood", "Appliances", "p2", "G-23", 1, 0, 42, "Needs repair"],
  ["Sofa set", "Furniture", "p4", "Villa 1", 1, 0, 260, "Good"],
  ["Dining table and chairs", "Furniture", "p4", "Villa 2", 1, 0, 180, "Good"],
];

/** Expenses, maintenance and inventory, dated relative to today. */
export function createOpsSeed(today: string): { expenses: Expense[]; maintenance: MaintenanceRequest[]; inventory: InventoryItem[] } {
  const thisMonth = monthOf(today);
  const expenses: Expense[] = [];
  const add = (e: Omit<Expense, "id">) => {
    if (e.date <= today) expenses.push({ ...e, id: `exp-${expenses.length + 1}` });
  };

  for (let k = 5; k >= 0; k--) {
    const month = shiftMonth(thisMonth, -k);
    RECURRING.forEach(([propertyId, day, category, description, vendor, amount, varies], i) =>
      add({ propertyId, unitId: null, category, description, vendor, amount: amount + (varies ? SEASON[(k + i) % SEASON.length] : 0), date: dateInMonth(month, day), method: category === "Salaries" ? "Cash" : "Bank transfer" }),
    );
  }
  for (const [k, propertyId, day, category, description, vendor, amount] of ONE_OFF)
    add({ propertyId, unitId: null, category, description, vendor, amount, date: dateInMonth(shiftMonth(thisMonth, -k), day), method: "Bank transfer" });

  const maintenance: MaintenanceRequest[] = JOBS.map((j, i) => ({
    id: `mnt-${i + 1}`,
    propertyId: j.propertyId,
    unitId: j.unit ? unitId(j.unit) : null,
    title: j.title,
    description: j.description,
    category: j.category,
    priority: j.priority,
    status: j.status,
    reportedAt: addDays(today, -j.ago),
    resolvedAt: j.doneAgo != null ? addDays(today, -j.doneAgo) : null,
    assignedTo: j.assignedTo ?? "",
    cost: j.cost ?? 0,
  }));

  // Each finished job shows up as an expense too.
  for (const m of maintenance)
    if (m.resolvedAt && m.cost > 0)
      add({ propertyId: m.propertyId, unitId: m.unitId, category: "Maintenance", description: m.title, vendor: m.assignedTo, amount: m.cost, date: m.resolvedAt, method: "Cash" });

  const inventory: InventoryItem[] = ITEMS.map(([name, category, propertyId, unit, quantity, minQuantity, unitCost, condition], i) => ({
    id: `inv-${i + 1}`,
    name,
    category,
    propertyId,
    unitId: unit ? unitId(unit) : null,
    quantity,
    minQuantity,
    unitCost,
    condition,
  }));

  return { expenses, maintenance, inventory };
}
