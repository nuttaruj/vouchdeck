import { describe, expect, it } from "vitest";
import { createSampleDocuments } from "@/lib/presets";
import { buildPromptPayPayload, normalizePromptPayId } from "@/lib/promptpay";
import {
  decodeDocumentShareToken,
  encodeDocumentShareToken,
} from "@/lib/share-codec";
import { calculateThaiTax } from "@/lib/tax";

describe("calculateThaiTax", () => {
  it("calculates VAT 7% and WHT 3% on pre-VAT taxable amount", () => {
    const result = calculateThaiTax({
      items: [
        { qty: 1, unitPrice: 32000 },
        { qty: 1, unitPrice: 13000 },
      ],
      discount: 0,
      includeVat: true,
      includeWht: true,
    });

    expect(result.subtotal).toBe(45000);
    expect(result.taxableAmount).toBe(45000);
    expect(result.vatAmount).toBe(3150);
    expect(result.whtAmount).toBe(1350);
    expect(result.netPayable).toBe(46800);
  });

  it("applies discount before VAT/WHT and clamps discount to subtotal", () => {
    const result = calculateThaiTax({
      items: [{ qty: 2, unitPrice: 10000 }],
      discount: 5000,
      includeVat: true,
      includeWht: false,
    });

    expect(result.subtotal).toBe(20000);
    expect(result.taxableAmount).toBe(15000);
    expect(result.vatAmount).toBe(1050);
    expect(result.whtAmount).toBe(0);
    expect(result.netPayable).toBe(16050);

    const clamped = calculateThaiTax({
      items: [{ qty: 1, unitPrice: 1000 }],
      discount: 9999,
      includeVat: false,
      includeWht: false,
    });
    expect(clamped.discount).toBe(1000);
    expect(clamped.netPayable).toBe(0);
  });
});

describe("PromptPay QR payload", () => {
  it("normalizes valid mobile and tax IDs and builds EMVCo payload", () => {
    expect(normalizePromptPayId("081-234-5678")).toBe("0812345678");
    expect(normalizePromptPayId("0-1055-64012-34-5")).toBe("0105564012345");
    expect(normalizePromptPayId("12345")).toBe("");

    const payload = buildPromptPayPayload("0812345678", 46800);
    expect(payload).not.toBeNull();
    expect(payload?.startsWith("000201")).toBe(true);
    expect(payload).toContain("A000000677010111");
  });

  it("returns null for invalid PromptPay ID", () => {
    expect(buildPromptPayPayload("invalid-id", 1000)).toBeNull();
  });
});

describe("Shareable URL codec", () => {
  it("round-trips UTF-8 Thai/English VouchDocument safely", () => {
    const sample = createSampleDocuments()[0];
    sample.notes = "ชำระมัดจำ 50% ก่อนเริ่มงาน";
    const token = encodeDocumentShareToken(sample);
    const decoded = decodeDocumentShareToken(token);

    expect(decoded).not.toBeNull();
    expect(decoded?.docNumber).toBe(sample.docNumber);
    expect(decoded?.notes).toBe("ชำระมัดจำ 50% ก่อนเริ่มงาน");
  });

  it("returns null on malformed token", () => {
    expect(decodeDocumentShareToken("not-valid-base64!!!")).toBeNull();
  });
});
