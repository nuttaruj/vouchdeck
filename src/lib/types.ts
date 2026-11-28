export type DocumentType = "quotation" | "tax-invoice";

export type DocumentStatus =
  | "draft"
  | "sent"
  | "approved"
  | "revision"
  | "paid";

export interface LineItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export interface TaxBreakdown {
  subtotal: number;
  discount: number;
  taxableAmount: number;
  vatRate: number;
  vatAmount: number;
  whtRate: number;
  whtAmount: number;
  netPayable: number;
}

export interface VouchDocument {
  id: string;
  docNumber: string;
  type: DocumentType;
  status: DocumentStatus;
  issueDate: string;
  dueDate: string;
  issuerName: string;
  issuerTaxId: string;
  issuerAddress: string;
  clientName: string;
  clientTaxId: string;
  clientAddress: string;
  promptPayId: string;
  items: LineItem[];
  discount: number;
  includeVat: boolean;
  includeWht: boolean;
  notes: string;
  revisionComment?: string;
  approvedAt?: string;
  updatedAt: string;
}

export interface DocumentPreset {
  id: string;
  label: string;
  badge: string;
  type: DocumentType;
  clientName: string;
  clientTaxId: string;
  clientAddress: string;
  items: LineItem[];
  discount: number;
  includeVat: boolean;
  includeWht: boolean;
  notes: string;
}
