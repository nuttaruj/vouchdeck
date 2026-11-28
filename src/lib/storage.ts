import { createSampleDocuments } from "./presets";
import type { VouchDocument } from "./types";

const STORAGE_KEY = "vouchdeck_docs_v1";

export type StorageMode = "demo" | "postgres";

export function readLocalDocuments(): VouchDocument[] {
  if (typeof window === "undefined") return createSampleDocuments();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSampleDocuments();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as VouchDocument[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : createSampleDocuments();
  } catch {
    return createSampleDocuments();
  }
}

export function writeLocalDocuments(docs: VouchDocument[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function upsertLocalDocument(doc: VouchDocument): VouchDocument[] {
  const existing = readLocalDocuments();
  const idx = existing.findIndex((d) => d.id === doc.id);
  const next =
    idx >= 0
      ? existing.map((d) => (d.id === doc.id ? doc : d))
      : [doc, ...existing];
  writeLocalDocuments(next);
  return next;
}

export function getLocalDocumentById(id: string): VouchDocument | null {
  const docs = readLocalDocuments();
  return docs.find((d) => d.id === id) ?? null;
}

export function resetLocalSampleData(): VouchDocument[] {
  const seed = createSampleDocuments();
  writeLocalDocuments(seed);
  return seed;
}

export async function fetchDocumentsWithMode(): Promise<{
  mode: StorageMode;
  documents: VouchDocument[];
}> {
  try {
    const res = await fetch("/api/documents", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        mode: StorageMode;
        documents: VouchDocument[];
      };
      if (data.mode === "postgres") {
        return { mode: "postgres", documents: data.documents };
      }
    }
  } catch {
    // Fallback to localStorage demo mode
  }
  return { mode: "demo", documents: readLocalDocuments() };
}

export async function saveDocumentWithMode(
  doc: VouchDocument
): Promise<{ mode: StorageMode; document: VouchDocument }> {
  upsertLocalDocument(doc);
  try {
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(doc),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        mode: StorageMode;
        document: VouchDocument;
      };
      return data;
    }
  } catch {
    // Keep local demo mode
  }
  return { mode: "demo", document: doc };
}
