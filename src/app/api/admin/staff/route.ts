import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { syncStaffToSupabase } from "@/lib/store/supabaseSync";
import { allStaff, cleanPermissions, createStaff, staffByEmail } from "@/lib/store/staff";

/** Staff accounts: admin only. Password hashes never leave the server. */

export const runtime = "nodejs";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicStaff(u: ReturnType<typeof allStaff>[number]) {
  const { passwordHash, ...rest } = u;
  void passwordHash;
  return rest;
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, staff: allStaff().map(publicStaff) });
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid body." }, { status: 400 });
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const name = String(body.name ?? "").trim().slice(0, 80);
  const password = String(body.password ?? "");
  const permissions = cleanPermissions(body.permissions);

  if (!EMAIL.test(email)) return NextResponse.json({ ok: false, message: "Enter a valid email." }, { status: 422 });
  if (!name) return NextResponse.json({ ok: false, message: "Name is required." }, { status: 422 });
  if (password.length < 10)
    return NextResponse.json({ ok: false, message: "Password must be at least 10 characters." }, { status: 422 });
  if (!permissions.length)
    return NextResponse.json({ ok: false, message: "Pick at least one role." }, { status: 422 });
  if (staffByEmail(email) || email === process.env.ADMIN_EMAIL?.trim().toLowerCase())
    return NextResponse.json({ ok: false, message: "That email is already in use." }, { status: 422 });

  const user = createStaff({ email, name, password, permissions });
  await syncStaffToSupabase(user).catch(() => {});
  return NextResponse.json({ ok: true, user: publicStaff(user) }, { status: 201 });
}
