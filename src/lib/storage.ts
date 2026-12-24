/**
 * Durable copy of CMS uploads in Supabase Storage (public bucket `uploads`).
 *
 * The runtime tier (`content/uploads/`) lives on the web server's disk and is
 * wiped whenever a new deployment archive is uploaded — which left tours and
 * packages pointing at images that no longer existed. Every upload is now also
 * mirrored here, and `/uploads/...` falls back to this bucket when the file is
 * not on disk, so stored URLs never change.
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY to create the bucket and write to it; with
 * only an anon key, run supabase/migrations/20261009_uploads_bucket.sql once.
 */

import "server-only";

const BASE = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/+$/, "");
const KEY = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ""
).trim();
const BUCKET = "uploads";

export const storageConfigured = () => Boolean(BASE && KEY);

const headers = (extra?: Record<string, string>) => ({
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  ...extra,
});

async function ensureBucket(): Promise<void> {
  await fetch(`${BASE}/storage/v1/bucket`, {
    method: "POST",
    headers: headers({ "Content-Type": "application/json" }),
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true }),
  }).catch(() => undefined);
}

/** Mirrors one file into the bucket. `rel` is e.g. "media/<uuid>.jpg". */
export async function mirrorToStorage(rel: string, data: Buffer, contentType: string): Promise<boolean> {
  if (!storageConfigured()) return false;
  const put = () =>
    fetch(`${BASE}/storage/v1/object/${BUCKET}/${rel}`, {
      method: "POST",
      headers: headers({ "Content-Type": contentType, "x-upsert": "true" }),
      body: new Uint8Array(data),
    });
  try {
    let res = await put();
    if (!res.ok && (res.status === 404 || res.status === 400)) {
      await ensureBucket();
      res = await put();
    }
    if (!res.ok) {
      console.warn(`[Storage] Could not mirror ${rel}: ${res.status} ${(await res.text()).slice(0, 120)}`);
    }
    return res.ok;
  } catch (err) {
    console.warn("[Storage] Unreachable:", (err as Error).message);
    return false;
  }
}

export async function readFromStorage(rel: string): Promise<Buffer | null> {
  if (!BASE) return null;
  try {
    const res = await fetch(`${BASE}/storage/v1/object/public/${BUCKET}/${rel}`, { cache: "no-store" });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export async function removeFromStorage(rel: string): Promise<void> {
  if (!storageConfigured()) return;
  await fetch(`${BASE}/storage/v1/object/${BUCKET}/${rel}`, { method: "DELETE", headers: headers() }).catch(
    () => undefined,
  );
}

/** Lists files in a bucket folder (for the admin media library). */
export async function listStorage(folder: string): Promise<{ name: string; size: number; modified: string }[]> {
  if (!storageConfigured()) return [];
  try {
    const res = await fetch(`${BASE}/storage/v1/object/list/${BUCKET}`, {
      method: "POST",
      headers: headers({ "Content-Type": "application/json" }),
      body: JSON.stringify({ prefix: folder, limit: 1000, sortBy: { column: "created_at", order: "desc" } }),
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as {
      name: string;
      created_at?: string;
      metadata?: { size?: number } | null;
    }[];
    return rows
      .filter((r) => r.metadata)
      .map((r) => ({
        name: r.name,
        size: r.metadata?.size ?? 0,
        modified: r.created_at ?? new Date(0).toISOString(),
      }));
  } catch {
    return [];
  }
}
