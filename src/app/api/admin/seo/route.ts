import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { packageById, savePackage, saveTour, tourById } from "@/lib/store/repo";
import { postById, savePost } from "@/lib/store/blog";
import { syncBlogToSupabase, syncPackageToSupabase, syncTourToSupabase } from "@/lib/store/supabaseSync";

/**
 * SEO metadata editor: sets ONLY the search title and description of a tour,
 * package or blog post. Open to admins and staff with the `seo` permission —
 * it can never change prices, content or publication state.
 */

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session?.permissions.includes("seo")) return NextResponse.json({ ok: false }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid body." }, { status: 400 });
  }

  const kind = String(body.kind ?? "");
  const id = String(body.id ?? "");
  const title = String(body.title ?? "").trim().slice(0, 120) || undefined;
  const description = String(body.description ?? "").trim().slice(0, 320) || undefined;

  if (kind === "tour") {
    const t = tourById(id);
    if (!t) return NextResponse.json({ ok: false }, { status: 404 });
    const saved = saveTour({ id: t.id, slug: t.slug, seo: { ...t.seo, title, description } });
    await syncTourToSupabase(saved).catch(() => {});
  } else if (kind === "package") {
    const p = packageById(id);
    if (!p) return NextResponse.json({ ok: false }, { status: 404 });
    const saved = savePackage({ id: p.id, slug: p.slug, title: p.title, seo: { ...p.seo, title, description } });
    await syncPackageToSupabase(saved).catch(() => {});
  } else if (kind === "blog") {
    const b = postById(id);
    if (!b) return NextResponse.json({ ok: false }, { status: 404 });
    const r = savePost(id, { seo: { ...b.seo, title, description } }, session.email);
    if ("error" in r) return NextResponse.json({ ok: false, message: r.error }, { status: 422 });
    await syncBlogToSupabase(r).catch(() => {});
  } else {
    return NextResponse.json({ ok: false, message: "Unknown kind." }, { status: 422 });
  }

  return NextResponse.json({ ok: true });
}
