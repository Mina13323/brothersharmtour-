import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { deleteStaffFromSupabase, syncStaffToSupabase } from "@/lib/store/supabaseSync";
import { cleanPermissions, deleteStaff, updateStaff } from "@/lib/store/staff";

/** Edit roles / reset password / remove a staff account: admin only. */

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid body." }, { status: 400 });
  }

  const password = typeof body.password === "string" && body.password ? body.password : undefined;
  if (password && password.length < 10)
    return NextResponse.json({ ok: false, message: "Password must be at least 10 characters." }, { status: 422 });
  const permissions = body.permissions !== undefined ? cleanPermissions(body.permissions) : undefined;
  if (permissions && !permissions.length)
    return NextResponse.json({ ok: false, message: "Pick at least one role." }, { status: 422 });

  const user = updateStaff(id, {
    name: typeof body.name === "string" ? body.name.slice(0, 80) : undefined,
    permissions,
    password,
  });
  if (!user) return NextResponse.json({ ok: false }, { status: 404 });
  await syncStaffToSupabase(user).catch(() => {});
  const { passwordHash, ...safe } = user;
  void passwordHash;
  return NextResponse.json({ ok: true, user: safe });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  const ok = deleteStaff(id);
  if (ok) await deleteStaffFromSupabase(id).catch(() => {});
  return NextResponse.json({ ok });
}
