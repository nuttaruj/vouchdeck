import { NextResponse } from "next/server";
import { getDocFromDb, isDbConfigured, upsertDocInDb } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isDbConfigured()) {
    return NextResponse.json({ mode: "demo", document: null });
  }
  try {
    const doc = await getDocFromDb(id);
    if (!doc) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ mode: "postgres", document: doc });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isDbConfigured()) {
    return NextResponse.json({ mode: "demo", document: null });
  }
  try {
    const existing = await getDocFromDb(id);
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const patch = (await req.json()) as {
      status?: "draft" | "sent" | "approved" | "revision" | "paid";
      revisionComment?: string;
      approvedAt?: string;
    };
    const updated = await upsertDocInDb({
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json({ mode: "postgres", document: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
