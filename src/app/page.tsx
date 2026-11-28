"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  FlipHorizontal2,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { DocumentCard3D } from "@/components/DocumentCard3D";
import { TopNav } from "@/components/TopNav";
import { DEFAULT_ISSUER, DOCUMENT_PRESETS } from "@/lib/presets";
import { encodeDocumentShareToken } from "@/lib/share-codec";
import { saveDocumentWithMode } from "@/lib/storage";
import type { DocumentType, LineItem, VouchDocument } from "@/lib/types";

const KineticStage3D = dynamic(
  () => import("@/components/KineticStage3D").then((m) => m.KineticStage3D),
  { ssr: false }
);

function createInitialDoc(): VouchDocument {
  const preset = DOCUMENT_PRESETS[0];
  return {
    id: "qt-2026-001",
    docNumber: "QT-2026-001",
    type: preset.type,
    status: "sent",
    issueDate: "2026-11-28",
    dueDate: "2026-12-12",
    ...DEFAULT_ISSUER,
    clientName: preset.clientName,
    clientTaxId: preset.clientTaxId,
    clientAddress: preset.clientAddress,
    items: preset.items.map((item) => ({ ...item })),
    discount: preset.discount,
    includeVat: preset.includeVat,
    includeWht: preset.includeWht,
    notes: preset.notes,
    updatedAt: new Date().toISOString(),
  };
}

export default function BuilderPage() {
  const router = useRouter();
  const [doc, setDoc] = useState<VouchDocument>(createInitialDoc);
  const [flipped, setFlipped] = useState(false);
  const [saving, setSaving] = useState(false);

  const applyPreset = (presetId: string) => {
    const preset = DOCUMENT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setDoc((prev) => ({
      ...prev,
      type: preset.type,
      docNumber:
        preset.type === "tax-invoice" ? "INV-2026-101" : "QT-2026-101",
      clientName: preset.clientName,
      clientTaxId: preset.clientTaxId,
      clientAddress: preset.clientAddress,
      items: preset.items.map((i) => ({ ...i })),
      discount: preset.discount,
      includeVat: preset.includeVat,
      includeWht: preset.includeWht,
      notes: preset.notes,
      updatedAt: new Date().toISOString(),
    }));
  };

  const updateItem = (
    id: string,
    field: keyof Omit<LineItem, "id">,
    value: string | number
  ) => {
    setDoc((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const addItem = () => {
    setDoc((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `item-${Date.now()}`,
          description: "Additional Consulting / Support",
          qty: 1,
          unitPrice: 5000,
        },
      ],
    }));
  };

  const removeItem = (id: string) => {
    setDoc((prev) => ({
      ...prev,
      items:
        prev.items.length > 1
          ? prev.items.filter((i) => i.id !== id)
          : prev.items,
    }));
  };

  const handleSendToPortal = async () => {
    setSaving(true);
    const id = doc.id || `doc-${Date.now()}`;
    const payload: VouchDocument = {
      ...doc,
      id,
      status: doc.status === "draft" ? "sent" : doc.status,
      updatedAt: new Date().toISOString(),
    };
    await saveDocumentWithMode(payload);
    const token = encodeDocumentShareToken(payload);
    setSaving(false);
    router.push(`/portal/${encodeURIComponent(id)}?d=${encodeURIComponent(token)}`);
  };

  return (
    <div className="relative min-h-screen">
      <KineticStage3D />
      <TopNav portalHref={`/portal/${encodeURIComponent(doc.id)}`} />

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Hero Header + 1-Click Presets */}
        <header className="mb-6 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-mono text-xs font-medium uppercase tracking-widest text-emerald-400">
                Obsidian Ledger · Instant Quote &amp; Thai Tax Invoice
              </p>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Create a Quote, VAT 7% / WHT 3% &amp; PromptPay QR in 10s.
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">1-Click Presets:</span>
              {DOCUMENT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className="min-h-[38px] rounded-xl border border-white/10 bg-slate-900/70 px-3 py-1.5 font-mono text-xs font-medium text-slate-200 backdrop-blur-xl transition hover:border-indigo-400/50 hover:bg-indigo-500/15"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* 2-Column Split Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left: Interactive Builder Panel (Glass Card) */}
          <section className="space-y-5 rounded-2xl border border-white/10 bg-slate-900/65 p-4 backdrop-blur-xl sm:p-6 lg:col-span-6">
            {/* Document Type & Number */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Document Type
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-slate-950/60 p-1">
                  {(
                    [
                      { value: "quotation", label: "Quotation" },
                      { value: "tax-invoice", label: "Tax Invoice" },
                    ] as { value: DocumentType; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setDoc((p) => ({ ...p, type: opt.value }))
                      }
                      className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                        doc.type === opt.value
                          ? "bg-emerald-500 text-slate-950"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="doc-number"
                  className="block text-xs font-medium text-slate-300"
                >
                  Document No.
                </label>
                <input
                  id="doc-number"
                  type="text"
                  value={doc.docNumber}
                  onChange={(e) =>
                    setDoc((p) => ({ ...p, docNumber: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Client Info */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="client-name"
                  className="block text-xs font-medium text-slate-300"
                >
                  Client Name
                </label>
                <input
                  id="client-name"
                  type="text"
                  value={doc.clientName}
                  onChange={(e) =>
                    setDoc((p) => ({ ...p, clientName: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label
                  htmlFor="client-tax-id"
                  className="block text-xs font-medium text-slate-300"
                >
                  Client Tax ID (13 digits)
                </label>
                <input
                  id="client-tax-id"
                  type="text"
                  value={doc.clientTaxId}
                  onChange={(e) =>
                    setDoc((p) => ({ ...p, clientTaxId: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Dynamic Line Items */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">
                  Line Items
                </span>
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-white/10"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Item
                </button>
              </div>

              {doc.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 items-center gap-2 rounded-xl border border-white/10 bg-slate-950/50 p-2.5"
                >
                  <input
                    type="text"
                    aria-label={`Item ${idx + 1} description`}
                    value={item.description}
                    onChange={(e) =>
                      updateItem(item.id, "description", e.target.value)
                    }
                    className="col-span-12 rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-emerald-500 sm:col-span-6"
                  />
                  <input
                    type="number"
                    min={1}
                    aria-label={`Item ${idx + 1} quantity`}
                    value={item.qty}
                    onChange={(e) =>
                      updateItem(item.id, "qty", Number(e.target.value) || 0)
                    }
                    className="col-span-4 rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-1.5 text-right font-mono text-xs text-white outline-none focus:border-emerald-500 sm:col-span-2"
                  />
                  <input
                    type="number"
                    min={0}
                    aria-label={`Item ${idx + 1} unit price`}
                    value={item.unitPrice}
                    onChange={(e) =>
                      updateItem(
                        item.id,
                        "unitPrice",
                        Number(e.target.value) || 0
                      )
                    }
                    className="col-span-6 rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-1.5 text-right font-mono text-xs text-white outline-none focus:border-emerald-500 sm:col-span-3"
                  />
                  <button
                    type="button"
                    aria-label="Remove item"
                    onClick={() => removeItem(item.id)}
                    className="col-span-2 inline-flex justify-center rounded-lg p-1.5 text-slate-400 hover:bg-red-500/15 hover:text-red-400 sm:col-span-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Thai Tax Controls & PromptPay */}
            <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="discount-input"
                  className="block text-xs font-medium text-slate-300"
                >
                  Discount (฿)
                </label>
                <input
                  id="discount-input"
                  type="number"
                  min={0}
                  value={doc.discount}
                  onChange={(e) =>
                    setDoc((p) => ({
                      ...p,
                      discount: Number(e.target.value) || 0,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label
                  htmlFor="promptpay-input"
                  className="block text-xs font-medium text-slate-300"
                >
                  PromptPay ID (Mobile / Tax ID)
                </label>
                <input
                  id="promptpay-input"
                  type="text"
                  value={doc.promptPayId}
                  onChange={(e) =>
                    setDoc((p) => ({ ...p, promptPayId: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 font-mono text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-xs font-medium text-slate-200">
                <input
                  type="checkbox"
                  checked={doc.includeVat}
                  onChange={(e) =>
                    setDoc((p) => ({ ...p, includeVat: e.target.checked }))
                  }
                  className="rounded border-white/20 bg-slate-900 text-emerald-500"
                />
                VAT 7% (ภาษีมูลค่าเพิ่ม)
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-xs font-medium text-amber-300">
                <input
                  type="checkbox"
                  checked={doc.includeWht}
                  onChange={(e) =>
                    setDoc((p) => ({ ...p, includeWht: e.target.checked }))
                  }
                  className="rounded border-white/20 bg-slate-900 text-amber-500"
                />
                WHT 3% (หัก ณ ที่จ่าย 3%)
              </label>
            </div>
          </section>

          {/* Right: 3D Interactive Live Preview */}
          <section className="space-y-4 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
              >
                <FlipHorizontal2 className="h-4 w-4" />
                {flipped ? "Flip to Front (Invoice)" : "Flip to QR / Back"}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleSendToPortal}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.35)] transition hover:bg-emerald-400 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {saving ? "Preparing Portal..." : "Send to Client Portal"}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <DocumentCard3D doc={doc} flipped={flipped} interactiveTilt />
          </section>
        </div>
      </main>
    </div>
  );
}
