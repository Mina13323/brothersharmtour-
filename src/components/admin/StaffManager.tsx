"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Field, Section, input } from "./fields";

type Permission = "blog" | "seo";
type StaffRow = { id: string; email: string; name: string; permissions: Permission[]; createdAt: string };

const ROLES: { label: string; description: string; permissions: Permission[] }[] = [
  { label: "Blog writer", description: "Writes, edits and publishes blog posts.", permissions: ["blog"] },
  { label: "SEO editor", description: "Edits search titles and descriptions only.", permissions: ["seo"] },
  { label: "Writer + SEO", description: "Both of the above.", permissions: ["blog", "seo"] },
];

const roleName = (p: Permission[]) =>
  ROLES.find((r) => r.permissions.length === p.length && r.permissions.every((x) => p.includes(x)))?.label ?? "Custom";

export default function StaffManager({ initialStaff }: { initialStaff: StaffRow[] }) {
  const router = useRouter();
  const [staff, setStaff] = useState(initialStaff);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: 0 });
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.name, email: form.email, password: form.password, permissions: ROLES[form.role].permissions }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMessage({ kind: "err", text: data.message ?? "Could not create the account." });
    setStaff((s) => [...s, data.user]);
    setForm({ name: "", email: "", password: "", role: form.role });
    setMessage({ kind: "ok", text: `Account created. Share the email and password with ${data.user.name} privately.` });
    router.refresh();
  }

  async function setRole(user: StaffRow, index: number) {
    const res = await fetch(`/api/admin/staff/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ permissions: ROLES[index].permissions }),
    });
    if (res.ok) setStaff((s) => s.map((u) => (u.id === user.id ? { ...u, permissions: ROLES[index].permissions } : u)));
  }

  async function resetPassword(user: StaffRow) {
    const password = prompt(`New password for ${user.name} (min 10 characters):`);
    if (!password) return;
    const res = await fetch(`/api/admin/staff/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? { kind: "ok", text: "Password updated." } : { kind: "err", text: data.message ?? "Could not update." });
  }

  async function remove(user: StaffRow) {
    if (!confirm(`Remove ${user.name}? They lose access immediately.`)) return;
    const res = await fetch(`/api/admin/staff/${user.id}`, { method: "DELETE" });
    if (res.ok) setStaff((s) => s.filter((u) => u.id !== user.id));
  }

  return (
    <div className="space-y-6">
      {message ? (
        <p className={`rounded-xl border px-4 py-2.5 text-sm ${message.kind === "ok" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-red-500/30 bg-red-500/10 text-red-300"}`}>
          {message.text}
        </p>
      ) : null}

      <Section title="Add a team member" description="They sign in at /admin/login and only see the sections their role allows — never tours pricing, inquiries, reviews or settings.">
        <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required>
            <input className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </Field>
          <Field label="Email" required>
            <input type="email" className={input} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </Field>
          <Field label="Temporary password" required description="At least 10 characters. You can reset it later.">
            <input type="text" className={input} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={10} required autoComplete="off" />
          </Field>
          <Field label="Role" required>
            <select className={input} value={form.role} onChange={(e) => setForm({ ...form, role: Number(e.target.value) })}>
              {ROLES.map((r, i) => (
                <option key={r.label} value={i}>{r.label} — {r.description}</option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <button disabled={busy} className="rounded-xl bg-teal-500 px-4 py-2 text-xs font-bold text-black hover:bg-teal-400 disabled:opacity-50">
              {busy ? "Creating…" : "Create account"}
            </button>
          </div>
        </form>
      </Section>

      <Section title="Team">
        {staff.length === 0 ? (
          <p className="text-sm text-stone-500">No team members yet.</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {staff.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-semibold text-white">{u.name}</p>
                  <p className="text-[11px] text-stone-500">{u.email} · {roleName(u.permissions)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    className={`${input} !w-auto`}
                    value={ROLES.findIndex((r) => roleName(u.permissions) === r.label)}
                    onChange={(e) => setRole(u, Number(e.target.value))}
                  >
                    {ROLES.map((r, i) => <option key={r.label} value={i}>{r.label}</option>)}
                  </select>
                  <button onClick={() => resetPassword(u)} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-stone-300 hover:bg-white/10">Reset password</button>
                  <button onClick={() => remove(u)} title="Remove" className="rounded-lg p-2 text-stone-400 hover:bg-red-500/10 hover:text-red-400"><Trash2 className="size-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
