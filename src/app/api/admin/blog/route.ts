import { NextResponse } from "next/server";
import { can, getSession } from "@/lib/auth";
import { allPosts, savePost } from "@/lib/store/blog";
import { syncBlogToSupabase } from "@/lib/store/supabaseSync";
import { parseBlogInput } from "@/lib/store/blogInput";

/** Admin blog: list + create. Open to admins and staff with the `blog` permission. */

export const runtime = "nodejs";

export async function GET() {
  if (!(await can("blog"))) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, posts: allPosts() });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.permissions.includes("blog")) return NextResponse.json({ ok: false }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid body." }, { status: 400 });
  }

  const result = savePost(null, parseBlogInput(body), session.email);
  if ("error" in result) return NextResponse.json({ ok: false, message: result.error }, { status: 422 });
  await syncBlogToSupabase(result).catch(() => {});
  return NextResponse.json({ ok: true, post: result }, { status: 201 });
}
