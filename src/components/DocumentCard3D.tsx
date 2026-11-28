"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { CheckCircle2, QrCode, ShieldCheck } from "lucide-react";
import { generatePromptPayQrDataUrl } from "@/lib/promptpay";
import { calculateThaiTax, formatTHB } from "@/lib/tax";
import type { VouchDocument } from "@/lib/types";

interface DocumentCard3DProps {
  doc: VouchDocument;
  flipped?: boolean;
  interactiveTilt?: boolean;
  showStamp?: boolean;
  showInlineQrOnFront?: boolean;
}

export function DocumentCard3D({
  doc,
  flipped = false,
  interactiveTilt = true,
  showStamp = false,
  showInlineQrOnFront = false,
}: DocumentCard3DProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50 });
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrPayload, setQrPayload] = useState<string | null>(null);

  const tax = calculateThaiTax({
    items: doc.items,
    discount: doc.discount,
    includeVat: doc.includeVat,
    includeWht: doc.includeWht,
  });

  useEffect(() => {
    let active = true;
    generatePromptPayQrDataUrl(doc.promptPayId, tax.netPayable)
      .then((res) => {
        if (!active) return;
        setQrDataUrl(res.dataUrl);
        setQrPayload(res.payload);
      })
      .catch(() => {
        if (!active) return;
        setQrDataUrl(null);
        setQrPayload(null);
      });
    return () => {
      active = false;
    };
  }, [doc.promptPayId, tax.netPayable]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!interactiveTilt || flipped) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const ry = (x - 0.5) * 12; // ±6deg
    const rx = (0.5 - y) * 12;
    setTilt({ rx, ry, mx: Math.round(x * 100), my: Math.round(y * 100) });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50 });
  };

  const isTaxInvoice = doc.type === "tax-invoice";

  return (
    <div
      className="vd-perspective w-full"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className={`vd-preserve-3d vd-tilt-disable-coarse relative w-full ${
          flipped ? "vd-rotate-y-180" : ""
        }`}
        style={
          !flipped && interactiveTilt
            ? {
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }
            : undefined
        }
      >
        {/* FRONT FACE: Ivory Paper Document */}
        <div
          data-testid="document-front"
          className="vd-backface-hidden print-card relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.65)] sm:p-7"
        >
          {/* Specular radial highlight on hover */}
          {interactiveTilt && !flipped && (
            <div
              aria-hidden="true"
              className="no-print pointer-events-none absolute inset-0 opacity-60 transition-opacity"
              style={{
                background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgba(99,102,241,0.08), transparent 55%)`,
              }}
            />
          )}

          {/* 3D Approval Stamp Slam */}
          {showStamp && (doc.status === "approved" || doc.status === "paid") && (
            <div
              data-testid="approval-stamp"
              className="animate-vd-stamp pointer-events-none absolute right-6 top-16 z-20 rounded-xl border-4 border-emerald-600/85 bg-emerald-50/90 px-4 py-1.5 text-center shadow-lg"
            >
              <p className="font-mono text-sm font-bold uppercase tracking-widest text-emerald-700">
                {doc.status === "paid" ? "PAID" : "APPROVED"}
              </p>
              {doc.approvedAt && (
                <p className="font-mono text-[10px] text-emerald-600">
                  {doc.approvedAt.slice(0, 10)}
                </p>
              )}
            </div>
          )}

          {/* Header */}
          <div className="relative flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <span className="inline-block rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                {isTaxInvoice
                  ? "TAX INVOICE · ใบกำกับภาษี"
                  : "QUOTATION · ใบเสนอราคา"}
              </span>
              <h2 className="mt-2 text-lg font-bold tracking-tight text-slate-900">
                {doc.issuerName}
              </h2>
              <p className="font-mono text-[11px] text-slate-500">
                Tax ID: {doc.issuerTaxId}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {doc.issuerAddress}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="font-mono text-base font-bold text-slate-900">
                {doc.docNumber}
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-500">
                Issue: {doc.issueDate}
              </p>
              <p className="font-mono text-[11px] text-slate-500">
                Due: {doc.dueDate}
              </p>
            </div>
          </div>

          {/* Bill To */}
          <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Bill To · ลูกค้า
            </p>
            <p className="mt-1 font-semibold text-slate-900">
              {doc.clientName || "—"}
            </p>
            {doc.clientTaxId && (
              <p className="font-mono text-[11px] text-slate-600">
                Tax ID: {doc.clientTaxId}
              </p>
            )}
            {doc.clientAddress && (
              <p className="mt-0.5 text-slate-600">{doc.clientAddress}</p>
            )}
          </div>

          {/* Line Items */}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-2 font-medium">Description</th>
                  <th className="whitespace-nowrap px-2 py-2 text-right font-medium">
                    Qty
                  </th>
                  <th className="whitespace-nowrap px-2 py-2 text-right font-medium">
                    Unit (฿)
                  </th>
                  <th className="whitespace-nowrap py-2 pl-2 text-right font-medium">
                    Amount (฿)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doc.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-2 font-medium text-slate-800">
                      {item.description || "Service Item"}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {item.qty}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {formatTHB(item.unitPrice)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-2 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatTHB(item.qty * item.unitPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Thai Tax Summary */}
          <div className="mt-4 flex flex-col gap-4 border-t border-slate-200 pt-4 sm:flex-row sm:items-end sm:justify-between">
            {showInlineQrOnFront && qrDataUrl ? (
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrDataUrl}
                  alt="Thai PromptPay QR"
                  className="h-20 w-20 rounded border border-slate-200 bg-white p-1"
                />
                <div className="text-[11px]">
                  <p className="font-semibold text-slate-800">
                    Thai QR PromptPay
                  </p>
                  <p className="font-mono text-slate-500">
                    ID: {doc.promptPayId}
                  </p>
                  <p className="mt-1 font-mono font-semibold text-emerald-700">
                    ฿{formatTHB(tax.netPayable)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 sm:max-w-[48%]">
                <p className="font-medium text-slate-700">Notes</p>
                <p className="mt-0.5 leading-relaxed">{doc.notes || "—"}</p>
              </div>
            )}

            <dl className="w-full space-y-1.5 text-xs sm:w-64">
              <div className="flex justify-between">
                <dt className="text-slate-500">Subtotal</dt>
                <dd className="font-mono tabular-nums text-slate-800">
                  ฿{formatTHB(tax.subtotal)}
                </dd>
              </div>
              {tax.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-slate-500">Discount</dt>
                  <dd className="font-mono tabular-nums text-slate-800">
                    -฿{formatTHB(tax.discount)}
                  </dd>
                </div>
              )}
              {doc.includeVat && (
                <div className="flex justify-between">
                  <dt className="text-slate-500">VAT 7%</dt>
                  <dd
                    data-testid="tax-vat-amount"
                    className="font-mono tabular-nums text-slate-800"
                  >
                    +฿{formatTHB(tax.vatAmount)}
                  </dd>
                </div>
              )}
              {doc.includeWht && (
                <div className="flex justify-between text-amber-700">
                  <dt>WHT 3% (หัก ณ ที่จ่าย)</dt>
                  <dd
                    data-testid="tax-wht-amount"
                    className="font-mono tabular-nums"
                  >
                    -฿{formatTHB(tax.whtAmount)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <dt>Net Payable</dt>
                <dd
                  data-testid="tax-net-payable"
                  className="font-mono tabular-nums text-emerald-700"
                >
                  ฿{formatTHB(tax.netPayable)}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* BACK FACE: PromptPay QR & Payment Terms */}
        <div
          data-testid="document-back"
          className="vd-backface-hidden vd-rotate-y-180 no-print absolute inset-0 flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.65)] sm:p-7"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-indigo-600" />
              <span className="text-sm font-bold text-slate-900">
                Thai QR PromptPay · ชำระเงิน
              </span>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
              EMVCo Standard
            </span>
          </div>

          <div className="my-4 flex flex-col items-center justify-center text-center">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt="PromptPay QR Code"
                className="h-44 w-44 rounded-xl border border-slate-200 bg-white p-2 shadow-sm"
              />
            ) : (
              <div className="flex h-44 w-44 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 text-xs text-slate-500">
                Enter a valid 10-digit mobile or 13-digit Tax ID to generate
                PromptPay QR
              </div>
            )}

            <p className="mt-3 font-mono text-lg font-bold tabular-nums text-slate-900">
              ฿{formatTHB(tax.netPayable)}
            </p>
            <p className="font-mono text-xs text-slate-500">
              PromptPay ID: {doc.promptPayId || "—"}
            </p>
            {qrPayload && (
              <p className="mt-1 max-w-full truncate font-mono text-[10px] text-slate-400">
                Payload: {qrPayload.slice(0, 36)}...
              </p>
            )}
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Payment Terms &amp; Verification</span>
            </div>
            <p className="text-slate-600">{doc.notes || "—"}</p>
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Doc {doc.docNumber} · VouchDeck Verified</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
