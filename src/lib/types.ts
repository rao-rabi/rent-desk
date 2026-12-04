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
  profile: Profile;
  seededMonth: string;
}

export const PROPERTY_TYPES: PropertyType[] = ["Residential", "Commercial", "Villas"];
export const PAYMENT_METHODS: PaymentMethod[] = ["Bank transfer", "Cash", "Cheque"];
export const DOCUMENT_TYPES: DocumentType[] = ["Lease contract", "ID copy", "Receipt", "Other"];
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
