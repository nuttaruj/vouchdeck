import { Pool } from "pg";
import type { VouchDocument } from "./types";

let pool: Pool | null = null;
let initialized = false;

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
    });
  }
  return pool;
}

async function ensureSchema(): Promise<void> {
  if (initialized) return;
  const db = getPool();
  await db.query(`
    CREATE TABLE IF NOT EXISTS vouchdeck_documents (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  initialized = true;
}

export async function listDocsFromDb(): Promise<VouchDocument[]> {
  if (!isDbConfigured()) return [];
  await ensureSchema();
  const res = await getPool().query<{ data: VouchDocument }>(
    "SELECT data FROM vouchdeck_documents ORDER BY updated_at DESC"
  );
  return res.rows.map((r) => r.data);
}

export async function getDocFromDb(id: string): Promise<VouchDocument | null> {
  if (!isDbConfigured()) return null;
  await ensureSchema();
  const res = await getPool().query<{ data: VouchDocument }>(
    "SELECT data FROM vouchdeck_documents WHERE id = $1 LIMIT 1",
    [id]
  );
  return res.rows[0]?.data ?? null;
}

export async function upsertDocInDb(doc: VouchDocument): Promise<VouchDocument> {
  await ensureSchema();
  await getPool().query(
    `INSERT INTO vouchdeck_documents (id, data, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (id) DO UPDATE
     SET data = EXCLUDED.data, updated_at = NOW()`,
    [doc.id, JSON.stringify(doc)]
  );
  return doc;
}
