import { NextResponse } from "next/server";
import { z } from "zod";
import { isDbConfigured, listDocsFromDb, upsertDocInDb } from "@/lib/db";
import type { VouchDocument } from "@/lib/types";

const lineItemSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(1),
  qty: z.number().nonnegative(),
  unitPrice: z.number().nonnegative(),
});

const documentSchema = z.object({
  id: z.string().min(1),
  docNumber: z.string().min(1),
  type: z.enum(["quotation", "tax-invoice"]),
  status: z.enum(["draft", "sent", "approved", "revision", "paid"]),
  issueDate: z.string(),
  dueDate: z.string(),
  issuerName: z.string(),
  issuerTaxId: z.string(),
  issuerAddress: z.string(),
  clientName: z.string(),
  clientTaxId: z.string(),
  clientAddress: z.string(),
  promptPayId: z.string(),
  items: z.array(lineItemSchema).min(1),
  discount: z.number().nonnegative(),
  includeVat: z.boolean(),
  includeWht: z.boolean(),
  notes: z.string(),
  revisionComment: z.string().optional(),
  approvedAt: z.string().optional(),
  updatedAt: z.string(),
});

export async function GET() {
  if (!isDbConfigured()) {
    return NextResponse.json({ mode: "demo", documents: [] });
  }
  try {
    const documents = await listDocsFromDb();
    return NextResponse.json({ mode: "postgres", documents });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Database error",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = documentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const doc: VouchDocument = parsed.data;
  if (!isDbConfigured()) {
    return NextResponse.json({ mode: "demo", document: doc });
  }

  try {
    const saved = await upsertDocInDb(doc);
    return NextResponse.json({ mode: "postgres", document: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
