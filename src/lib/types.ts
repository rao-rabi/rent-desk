export type PropertyType = "Residential" | "Commercial" | "Villas";
export type UnitStatus = "Occupied" | "Vacant";
export type PaymentMethod = "Cash" | "Bank transfer" | "Cheque";
export type DocumentType = "Lease contract" | "ID copy" | "Receipt" | "Other";
export type PaymentStatus = "Paid" | "Partial" | "Overdue" | "Upcoming";

export interface Property {
  id: string;
  name: string;
  area: string;
  type: PropertyType;
  address: string;
  color: string;
}

export interface Unit {
  id: string;
  propertyId: string;
  label: string;
  bedrooms: number;
  monthlyRent: number;
  status: UnitStatus;
}

export interface Tenant {
  id: string;
  name: string;
  phone: string;
  email: string;
  nationalId: string;
  unitId: string;
  contractStart: string; // YYYY-MM-DD
  contractEnd: string; // YYYY-MM-DD
  monthlyRent: number;
  deposit: number;
  notes: string;
  active: boolean;
}

export interface Payment {
  id: string;
  tenantId: string;
  unitId: string;
  month: string; // YYYY-MM
  amountDue: number;
  amountPaid: number;
  dueDate: string;
  paidDate: string | null;
  method: PaymentMethod | null;
  reference: string;
}

export interface DocumentRecord {
  id: string;
  tenantId: string;
  type: DocumentType;
  fileName: string;
  uploadedAt: string;
  size: number;
}

export type ExpenseCategory = "Maintenance" | "Utilities" | "Salaries" | "Cleaning" | "Insurance" | "Government fees" | "Supplies" | "Other";
export type MaintenanceCategory = "Plumbing" | "Electrical" | "AC" | "Appliance" | "Structural" | "Other";
export type MaintenancePriority = "Low" | "Medium" | "High" | "Urgent";
export type MaintenanceStatus = "Open" | "In progress" | "Resolved";
export type InventoryCategory = "Appliances" | "Furniture" | "Spare parts" | "Safety" | "Other";
export type InventoryCondition = "New" | "Good" | "Fair" | "Needs repair";
export type ContractStatus = "Active" | "Expiring" | "Expired" | "Ended";

export interface Expense {
  id: string;
  propertyId: string;
  unitId: string | null;
  category: ExpenseCategory;
  description: string;
  vendor: string;
  amount: number;
  date: string; // YYYY-MM-DD
  method: PaymentMethod;
}

export interface MaintenanceRequest {
  id: string;
  propertyId: string;
  /** null for a common area */
  unitId: string | null;
  title: string;
  description: string;
  category: MaintenanceCategory;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  reportedAt: string;
  resolvedAt: string | null;
  assignedTo: string;
  cost: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  propertyId: string;
  /** null when kept in the property's store room */
  unitId: string | null;
  quantity: number;
  /** stock below this is flagged as low; 0 means not tracked */
  minQuantity: number;
  unitCost: number;
  condition: InventoryCondition;
}

export interface Profile {
  name: string;
  company: string;
  email: string;
  phone: string;
}

export interface DemoData {
  properties: Property[];
  units: Unit[];
  tenants: Tenant[];
  payments: Payment[];
  documents: DocumentRecord[];
  expenses: Expense[];
  maintenance: MaintenanceRequest[];
  inventory: InventoryItem[];
  profile: Profile;
  seededMonth: string;
}

export const PROPERTY_TYPES: PropertyType[] = ["Residential", "Commercial", "Villas"];
export const PAYMENT_METHODS: PaymentMethod[] = ["Bank transfer", "Cash", "Cheque"];
export const DOCUMENT_TYPES: DocumentType[] = ["Lease contract", "ID copy", "Receipt", "Other"];
export const EXPENSE_CATEGORIES: ExpenseCategory[] = ["Maintenance", "Utilities", "Salaries", "Cleaning", "Insurance", "Government fees", "Supplies", "Other"];
export const MAINTENANCE_CATEGORIES: MaintenanceCategory[] = ["Plumbing", "Electrical", "AC", "Appliance", "Structural", "Other"];
export const MAINTENANCE_PRIORITIES: MaintenancePriority[] = ["Urgent", "High", "Medium", "Low"];
export const MAINTENANCE_STATUSES: MaintenanceStatus[] = ["Open", "In progress", "Resolved"];
export const INVENTORY_CATEGORIES: InventoryCategory[] = ["Appliances", "Furniture", "Spare parts", "Safety", "Other"];
export const INVENTORY_CONDITIONS: InventoryCondition[] = ["New", "Good", "Fair", "Needs repair"];
export const MUSCAT_AREAS = [
  "Al Khuwair",
  "Al Ghubrah",
  "Qurum",
  "Bausher",
  "Madinat Sultan Qaboos",
  "Al Mouj",
  "Azaiba",
  "Al Hail",
  "Seeb",
  "Mabelah",
  "Ruwi",
  "Muttrah",
  "Al Ansab",
  "Al Amerat",
  "Muscat Hills",
];
