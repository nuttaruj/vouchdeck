"use client";

import dynamic from "next/dynamic";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Copy,
  MessageSquareWarning,
  Printer,
  RotateCcw,
} from "lucide-react";
import { DocumentCard3D } from "@/components/DocumentCard3D";
import { TopNav } from "@/components/TopNav";
import { createSampleDocuments } from "@/lib/presets";
import {
  decodeDocumentShareToken,
  encodeDocumentShareToken,
} from "@/lib/share-codec";
import {
  getLocalDocumentById,
  saveDocumentWithMode,
  upsertLocalDocument,
} from "@/lib/storage";
import type { DocumentStatus, VouchDocument } from "@/lib/types";

const KineticStage3D = dynamic(
  () => import("@/components/KineticStage3D").then((m) => m.KineticStage3D),
  { ssr: false }
);

const PORTAL_STEPS: { key: DocumentStatus; label: string }[] = [
  { key: "draft", label: "Draft" },
  { key: "sent", label: "Sent" },
  { key: "approved", label: "Approved" },
  { key: "paid", label: "Paid" },
];

export default function ClientPortalPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const docId = decodeURIComponent(params.id ?? "qt-2026-001");

  const [doc, setDoc] = useState<VouchDocument | null>(null);
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [revisionInput, setRevisionInput] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadDoc() {
      const token = searchParams.get("d");
      if (token) {
        const decoded = decodeDocumentShareToken(token);
        if (decoded && active) {
          upsertLocalDocument(decoded);
          setDoc(decoded);
          return;
        }
      }

      try {
        const res = await fetch(`/api/documents/${encodeURIComponent(docId)}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as {
            mode: string;
            document: VouchDocument | null;
          };
          if (data.document && active) {
            setDoc(data.document);
            return;
          }
        }
      } catch {
        // Fallback to localStorage
      }

      const local = getLocalDocumentById(docId);
      if (active) {
        setDoc(local ?? createSampleDocuments()[0]);
      }
    }

    loadDoc();
    return () => {
      active = false;
    };
  }, [docId, searchParams]);

  const handleApprove = async () => {
    if (!doc) return;
    const updated: VouchDocument = {
      ...doc,
      status: "approved",
      approvedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setDoc(updated);
    await saveDocumentWithMode(updated);
  };

  const handleMarkPaid = async () => {
    if (!doc) return;
    const updated: VouchDocument = {
      ...doc,
      status: "paid",
      approvedAt: doc.approvedAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setDoc(updated);
    await saveDocumentWithMode(updated);
  };

  const handleSubmitRevision = async () => {
    if (!doc || !revisionInput.trim()) return;
    const updated: VouchDocument = {
      ...doc,
      status: "revision",
      revisionComment: revisionInput.trim(),
      updatedAt: new Date().toISOString(),
    };
    setDoc(updated);
    setRevisionOpen(false);
    await saveDocumentWithMode(updated);
  };

  const handleCopyShareLink = async () => {
    if (!doc) return;
    const token = encodeDocumentShareToken(doc);
    const url = `${window.location.origin}/portal/${encodeURIComponent(
      doc.id
    )}?d=${encodeURIComponent(token)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const currentStepIndex = doc
    ? Math.max(
        0,
        PORTAL_STEPS.findIndex((s) => s.key === doc.status)
      )
    : 1;

  return (
    <div className="relative min-h-screen">
      <KineticStage3D />
      <TopNav portalHref={`/portal/${encodeURIComponent(docId)}`} />

      <main className="relative z-10 mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Status Stepper + Action Bar */}
        <div className="no-print mb-6 space-y-4 rounded-2xl border border-white/10 bg-slate-900/65 p-4 backdrop-blur-xl sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-slate-400">
                Client Portal · {doc?.docNumber ?? docId}
              </p>
              <h1 className="mt-1 text-lg font-bold text-white sm:text-xl">
                Review, Approve &amp; Pay with Thai QR PromptPay
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {doc?.status !== "approved" && doc?.status !== "paid" ? (
                <button
                  type="button"
                  onClick={handleApprove}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.35)] transition hover:bg-emerald-400"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve Quote
                </button>
              ) : doc?.status === "approved" ? (
                <button
                  type="button"
                  onClick={handleMarkPaid}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-400"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark as Paid
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => setRevisionOpen((v) => !v)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Request Revision
              </button>

              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedLink ? "Link Copied!" : "Copy Share Link"}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </button>
            </div>
          </div>

          {/* Stepper */}
          <ol className="grid grid-cols-4 gap-2 pt-2">
            {PORTAL_STEPS.map((step, idx) => {
              const reached =
                doc?.status === "revision"
                  ? idx <= 1
                  : idx <= currentStepIndex;
              return (
                <li
                  key={step.key}
                  className={`rounded-xl border px-3 py-2 text-center font-mono text-xs font-medium ${
                    reached
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-white/10 bg-slate-950/50 text-slate-500"
                  }`}
                >
                  {step.label}
                </li>
              );
            })}
          </ol>

          {doc?.status === "revision" && doc.revisionComment && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <MessageSquareWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold">Revision Requested</p>
                <p className="mt-0.5 text-amber-100/90">
                  {doc.revisionComment}
                </p>
              </div>
            </div>
          )}

          {revisionOpen && (
            <div className="space-y-2 rounded-xl border border-white/10 bg-slate-950/70 p-3">
              <label
                htmlFor="revision-comment"
                className="block text-xs font-medium text-slate-300"
              >
                Revision Comment for {doc?.issuerName}
              </label>
              <textarea
                id="revision-comment"
                rows={2}
                value={revisionInput}
                onChange={(e) => setRevisionInput(e.target.value)}
                placeholder="e.g., Please split milestone 1 into 2 phases..."
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRevisionOpen(false)}
                  className="rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmitRevision}
                  className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Submit Revision
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Printable Document Sheet with 3D Approval Stamp + Inline QR */}
        {doc && (
          <DocumentCard3D
            doc={doc}
            interactiveTilt={false}
            showStamp
            showInlineQrOnFront
          />
        )}
      </main>
    </div>
  );
}
