import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { deletePost, postById, savePost } from "@/lib/store/blog";
import { deleteBlogFromSupabase, syncBlogToSupabase } from "@/lib/store/supabaseSync";
import { parseBlogInput } from "@/lib/store/blogInput";

/** Admin single post: read, update, delete. */

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session?.permissions.includes("blog")) return NextResponse.json({ ok: false }, { status: 401 });
  const post = postById((await params).id);
  if (!post) return NextResponse.json({ ok: false }, { status: 404 });
  return NextResponse.json({ ok: true, post });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session?.permissions.includes("blog")) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  if (!postById(id)) return NextResponse.json({ ok: false }, { status: 404 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid body." }, { status: 400 });
  }

  const result = savePost(id, parseBlogInput(body), session.email);
  if ("error" in result) return NextResponse.json({ ok: false, message: result.error }, { status: 422 });
  await syncBlogToSupabase(result).catch(() => {});
  return NextResponse.json({ ok: true, post: result });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session?.permissions.includes("blog")) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  if (!postById(id)) return NextResponse.json({ ok: false }, { status: 404 });
  const ok = deletePost(id);
  if (ok) await deleteBlogFromSupabase(id).catch(() => {});
  return NextResponse.json({ ok });
}
