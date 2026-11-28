import type { LineItem, TaxBreakdown } from "./types";

export const THAI_VAT_RATE = 0.07;
export const THAI_WHT_RATE = 0.03;

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateThaiTax(params: {
  items: Pick<LineItem, "qty" | "unitPrice">[];
  discount: number;
  includeVat: boolean;
  includeWht: boolean;
}): TaxBreakdown {
  const rawSubtotal = params.items.reduce((sum, item) => {
    const qty = Number.isFinite(item.qty) && item.qty > 0 ? item.qty : 0;
    const price =
      Number.isFinite(item.unitPrice) && item.unitPrice > 0
        ? item.unitPrice
        : 0;
    return sum + qty * price;
  }, 0);

  const subtotal = round2(rawSubtotal);
  const rawDiscount =
    Number.isFinite(params.discount) && params.discount > 0
      ? params.discount
      : 0;
  const discount = round2(Math.min(rawDiscount, subtotal));
  const taxableAmount = round2(subtotal - discount);

  const vatRate = params.includeVat ? THAI_VAT_RATE : 0;
  const vatAmount = params.includeVat
    ? round2(taxableAmount * THAI_VAT_RATE)
    : 0;

  // Thai Withholding Tax (หัก ณ ที่จ่าย 3%) is calculated on pre-VAT taxable amount
  const whtRate = params.includeWht ? THAI_WHT_RATE : 0;
  const whtAmount = params.includeWht
    ? round2(taxableAmount * THAI_WHT_RATE)
    : 0;

  const netPayable = round2(taxableAmount + vatAmount - whtAmount);

  return {
    subtotal,
    discount,
    taxableAmount,
    vatRate,
    vatAmount,
    whtRate,
    whtAmount,
    netPayable,
  };
}

export function formatTHB(amount: number): string {
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
