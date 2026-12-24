"use client";

import { useState } from "react";

import { input } from "./fields";

/**
 * Inline search-title / description editor for tours, packages and blog
 * posts. Each row saves on its own and can change nothing but those two
 * fields, which is exactly the access an SEO role should have.
 */

export type SeoRow = {
  kind: "tour" | "package" | "blog";
  id: string;
  label: string;
  path: string;
  title: string;
  description: string;
  /** Text Google falls back to when the fields are blank. */
  fallbackTitle: string;
  fallbackDescription: string;
};

const tone = (n: number, min: number, max: number) =>
  n === 0 ? "text-stone-500" : n < min || n > max ? "text-amber-400" : "text-emerald-400";

function Row({ row }: { row: SeoRow }) {
  const [title, setTitle] = useState(row.title);
  const [description, setDescription] = useState(row.description);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const dirty = title !== row.title || description !== row.description;

  async function save() {
    setState("saving");
    const res = await fetch("/api/admin/seo", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: row.kind, id: row.id, title, description }),
    }).catch(() => null);
    if (res?.ok) {
      row.title = title;
      row.description = description;
      setState("saved");
    } else setState("error");
  }

  const t = title || row.fallbackTitle;
  const d = description || row.fallbackDescription;

  return (
    <li className="space-y-3 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-white">{row.label}</p>
          <p className="text-[11px] text-stone-500">{row.path}</p>
        </div>
        <button
          onClick={save}
          disabled={!dirty || state === "saving"}
          className="rounded-lg bg-teal-500 px-3 py-1.5 text-xs font-bold text-black hover:bg-teal-400 disabled:opacity-40"
        >
          {state === "saving" ? "Saving…" : "Save"}
        </button>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <label className="block">
          <input className={input} value={title} onChange={(e) => { setTitle(e.target.value); setState("idle"); }} placeholder={row.fallbackTitle} />
          <span className={`mt-1 block text-[10px] ${tone(t.length, 30, 60)}`}>Title {t.length}/60</span>
        </label>
        <label className="block">
          <textarea className={input} rows={2} value={description} onChange={(e) => { setDescription(e.target.value); setState("idle"); }} placeholder={row.fallbackDescription} />
          <span className={`mt-1 block text-[10px] ${tone(d.length, 110, 160)}`}>Description {d.length}/160</span>
        </label>
      </div>
      {state === "saved" && !dirty ? <p className="text-[11px] text-emerald-400">Saved — live on the site.</p> : null}
      {state === "error" ? <p className="text-[11px] text-red-400">Could not save. Please retry.</p> : null}
    </li>
  );
}

export default function SeoEditor({ groups }: { groups: { heading: string; rows: SeoRow[] }[] }) {
  return (
    <div className="space-y-8">
      {groups.map((g) => (
        <section key={g.heading} className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-400">{g.heading}</h2>
          {g.rows.length === 0 ? (
            <p className="text-sm text-stone-500">Nothing here yet.</p>
          ) : (
            <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10 bg-[#101c1f]">
              {g.rows.map((r) => (
                <Row key={`${r.kind}-${r.id}`} row={r} />
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
