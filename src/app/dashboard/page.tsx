"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Database,
  ExternalLink,
  HardDrive,
  RotateCcw,
} from "lucide-react";
import { TopNav } from "@/components/TopNav";
import {
  fetchDocumentsWithMode,
  resetLocalSampleData,
  type StorageMode,
} from "@/lib/storage";
import { calculateThaiTax, formatTHB } from "@/lib/tax";
import type { DocumentStatus, VouchDocument } from "@/lib/types";

const KineticStage3D = dynamic(
  () => import("@/components/KineticStage3D").then((m) => m.KineticStage3D),
  { ssr: false }
);

const STATUS_BADGE: Record<DocumentStatus, string> = {
  draft: "border-slate-500/30 bg-slate-500/15 text-slate-300",
  sent: "border-indigo-400/30 bg-indigo-500/15 text-indigo-300",
  approved: "border-emerald-400/30 bg-emerald-500/15 text-emerald-300",
  revision: "border-amber-400/30 bg-amber-500/15 text-amber-300",
  paid: "border-emerald-400/40 bg-emerald-500/25 text-emerald-200",
};

export default function DashboardPage() {
  const [docs, setDocs] = useState<VouchDocument[]>([]);
  const [mode, setMode] = useState<StorageMode>("demo");

  useEffect(() => {
    let active = true;
    fetchDocumentsWithMode().then((res) => {
      if (!active) return;
      setMode(res.mode);
      setDocs(res.documents);
    });
    return () => {
      active = false;
    };
  }, []);

  const kpis = useMemo(() => {
    let totalPipeline = 0;
    let approvedTotal = 0;
    let paidTotal = 0;
    let openTotal = 0;

    for (const d of docs) {
      const { netPayable } = calculateThaiTax({
        items: d.items,
        discount: d.discount,
        includeVat: d.includeVat,
        includeWht: d.includeWht,
      });
      totalPipeline += netPayable;
      if (d.status === "approved") approvedTotal += netPayable;
      else if (d.status === "paid") paidTotal += netPayable;
      else openTotal += netPayable;
    }

    return { totalPipeline, approvedTotal, paidTotal, openTotal };
  }, [docs]);

  const handleResetSample = () => {
    const seeded = resetLocalSampleData();
    setDocs(seeded);
  };

  return (
    <div className="relative min-h-screen">
      <KineticStage3D />
      <TopNav />

      <main className="relative z-10 mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Header + Storage Mode Pill */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Ledger Dashboard
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Track Thai quotations, tax invoices, WHT 3%, and client portal
              approvals
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="storage-mode-badge"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-900/70 px-3 py-1.5 font-mono text-xs text-slate-200 backdrop-blur-xl"
            >
              {mode === "postgres" ? (
                <>
                  <Database className="h-3.5 w-3.5 text-emerald-400" />
                  PostgreSQL Connected
                </>
              ) : (
                <>
                  <HardDrive className="h-3.5 w-3.5 text-indigo-400" />
                  LocalStorage Demo Mode
                </>
              )}
            </span>

            {mode === "demo" && (
              <button
                type="button"
                onClick={handleResetSample}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Sample Data
              </button>
            )}
          </div>
        </header>

        {/* KPI Summary Row */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            {
              label: "Total Pipeline",
              value: kpis.totalPipeline,
              accent: "text-white",
            },
            {
              label: "Approved",
              value: kpis.approvedTotal,
              accent: "text-emerald-400",
            },
            {
              label: "Paid",
              value: kpis.paidTotal,
              accent: "text-emerald-300",
            },
            {
              label: "Draft / Sent",
              value: kpis.openTotal,
              accent: "text-indigo-300",
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-white/10 bg-slate-900/65 p-4 backdrop-blur-xl"
            >
              <p className="text-xs text-slate-400">{kpi.label}</p>
              <p
                className={`mt-1.5 font-mono text-lg font-bold tabular-nums sm:text-2xl ${kpi.accent}`}
              >
                ฿{formatTHB(kpi.value)}
              </p>
            </div>
          ))}
        </section>

        {/* Desktop Table */}
        <section className="hidden overflow-hidden rounded-2xl border border-white/10 bg-slate-900/65 backdrop-blur-xl sm:block">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-slate-950/60 text-slate-400">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3 font-medium">
                    Doc No.
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 font-medium">
                    Type
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 font-medium">
                    Client
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 font-medium">
                    Status
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Net Payable
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {docs.map((doc) => {
                  const { netPayable } = calculateThaiTax({
                    items: doc.items,
                    discount: doc.discount,
                    includeVat: doc.includeVat,
                    includeWht: doc.includeWht,
                  });
                  return (
                    <tr key={doc.id} className="hover:bg-white/[0.03]">
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-white">
                        {doc.docNumber}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-300">
                        {doc.type === "tax-invoice"
                          ? "Tax Invoice"
                          : "Quotation"}
                      </td>
                      <td className="px-4 py-3 text-slate-200">
                        {doc.clientName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase ${
                            STATUS_BADGE[doc.status]
                          }`}
                        >
                          {doc.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold tabular-nums text-emerald-300">
                        ฿{formatTHB(netPayable)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          href={`/portal/${encodeURIComponent(doc.id)}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10"
                        >
                          Open Portal <ExternalLink className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Mobile Stacked Cards (< 640px) */}
        <section className="space-y-3 sm:hidden">
          {docs.map((doc) => {
            const { netPayable } = calculateThaiTax({
              items: doc.items,
              discount: doc.discount,
              includeVat: doc.includeVat,
              includeWht: doc.includeWht,
            });
            return (
              <div
                key={doc.id}
                className="rounded-2xl border border-white/10 bg-slate-900/65 p-4 backdrop-blur-xl"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-white">
                    {doc.docNumber}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${
                      STATUS_BADGE[doc.status]
                    }`}
                  >
                    {doc.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300">{doc.clientName}</p>
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="font-mono text-sm font-bold tabular-nums text-emerald-300">
                    ฿{formatTHB(netPayable)}
                  </span>
                  <Link
                    href={`/portal/${encodeURIComponent(doc.id)}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Open Portal <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
