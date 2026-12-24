"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ExternalLink, ImagePlus, Save, Trash2 } from "lucide-react";

import { Field, Section, input } from "./fields";
import type { BlogPostRecord } from "@/lib/store/types";

/**
 * Blog post editor. Body is light Markdown (## headings, lists, **bold**,
 * [links](url), ![alt](url)); the SEO panel shows live length hints so a
 * writer can hit the ranges search engines display in full.
 */

type TourOption = { slug: string; title: string };

const range = (n: number, min: number, max: number) =>
  n === 0 ? "text-stone-500" : n < min || n > max ? "text-amber-400" : "text-emerald-400";

export default function BlogEditor({
  initialPost,
  tours,
  isNew,
}: {
  initialPost: BlogPostRecord;
  tours: TourOption[];
  isNew?: boolean;
}) {
  const router = useRouter();
  const [post, setPost] = useState(initialPost);
  const [tagText, setTagText] = useState(initialPost.tags.join(", "));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadFor, setUploadFor] = useState<"cover" | "inline">("cover");

  const set = <K extends keyof BlogPostRecord>(key: K, value: BlogPostRecord[K]) =>
    setPost((p) => ({ ...p, [key]: value }));

  const seoTitle = post.seo?.title ?? "";
  const seoDesc = post.seo?.description ?? "";

  async function save(status?: "draft" | "published") {
    setBusy(true);
    setMessage(null);
    const payload = {
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      body: post.body,
      category: post.category,
      author: post.author,
      coverImage: post.coverImage,
      relatedTours: post.relatedTours,
      tags: tagText.split(",").map((t) => t.trim()).filter(Boolean),
      seo: { title: seoTitle, description: seoDesc },
      status: status ?? post.status,
    };
    try {
      const res = await fetch(isNew ? "/api/admin/blog" : `/api/admin/blog/${post.id}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ kind: "err", text: data.message ?? "Could not save." });
        return;
      }
      if (isNew) {
        router.replace(`/admin/blog/${data.post.id}`);
        return;
      }
      setPost(data.post);
      setMessage({ kind: "ok", text: data.post.status === "published" ? "Saved and live." : "Draft saved." });
      router.refresh();
    } catch {
      setMessage({ kind: "err", text: "Network error — please try again." });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this post permanently?")) return;
    const res = await fetch(`/api/admin/blog/${post.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/admin/blog");
      router.refresh();
    } else setMessage({ kind: "err", text: "Could not delete." });
  }

  async function upload(file: File) {
    setMessage(null);
    const form = new FormData();
    form.append("files", file);
    const res = await fetch("/api/admin/media", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    const url: string | undefined = data.saved?.[0];
    if (!url) {
      setMessage({ kind: "err", text: data.failed?.[0]?.error ?? "Upload failed." });
      return;
    }
    if (uploadFor === "cover") {
      set("coverImage", { src: url, alt: post.coverImage?.alt ?? "" } as BlogPostRecord["coverImage"]);
    } else {
      const el = bodyRef.current;
      const at = el?.selectionStart ?? post.body.length;
      const snippet = `\n\n![Describe the image](${url})\n\n`;
      set("body", post.body.slice(0, at) + snippet + post.body.slice(at));
    }
  }

  function wrap(before: string, after = before) {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    set("body", post.body.slice(0, s) + before + post.body.slice(s, e) + after + post.body.slice(e));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">{isNew ? "New post" : "Edit post"}</h1>
          <p className="mt-1 text-sm text-stone-400">
            {post.status === "published" ? "Live on the website." : "Draft — only visible here until published."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!isNew && post.status === "published" ? (
            <Link href={`/blog/${post.slug}`} target="_blank" className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-stone-300 hover:bg-white/10">
              <ExternalLink className="size-3.5" /> View
            </Link>
          ) : null}
          {!isNew ? (
            <button onClick={remove} className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10">
              <Trash2 className="size-3.5" /> Delete
            </button>
          ) : null}
          <button disabled={busy} onClick={() => save("draft")} className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-50">
            <Save className="size-3.5" /> Save draft
          </button>
          <button disabled={busy} onClick={() => save("published")} className="rounded-xl bg-teal-500 px-4 py-2 text-xs font-bold text-black hover:bg-teal-400 disabled:opacity-50">
            {post.status === "published" ? "Update live post" : "Publish"}
          </button>
        </div>
      </div>

      {message ? (
        <p className={`rounded-xl border px-4 py-2.5 text-sm ${message.kind === "ok" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-red-500/30 bg-red-500/10 text-red-300"}`}>
          {message.text}
        </p>
      ) : null}

      <Section title="Article" description="The headline, summary and body readers see." appearsOn="Blog list card and the article page">
        <Field label="Title" required description="Lead with the search phrase people type, e.g. “Best snorkelling spots in Sharm El Sheikh”.">
          <input className={input} value={post.title} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field label="Summary" description="One or two sentences. Shown on the blog card and used as the search description if you do not set one below.">
          <textarea className={input} rows={2} value={post.excerpt} onChange={(e) => set("excerpt", e.target.value)} />
        </Field>
        <Field label="Body" description="Markdown: ## Heading, ### Subheading, - list, 1. numbered, **bold**, [text](url), > quote.">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {[
              ["H2", () => wrap("\n\n## ", "\n\n")],
              ["H3", () => wrap("\n\n### ", "\n\n")],
              ["Bold", () => wrap("**")],
              ["Italic", () => wrap("*")],
              ["Link", () => wrap("[", "](https://)")],
              ["List", () => wrap("\n- ", "")],
            ].map(([label, fn]) => (
              <button key={label as string} type="button" onClick={fn as () => void} className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-stone-300 hover:bg-white/10">
                {label as string}
              </button>
            ))}
            <button type="button" onClick={() => { setUploadFor("inline"); fileRef.current?.click(); }} className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-stone-300 hover:bg-white/10">
              <ImagePlus className="size-3" /> Image
            </button>
          </div>
          <textarea ref={bodyRef} className={`${input} font-mono leading-relaxed`} rows={22} value={post.body} onChange={(e) => set("body", e.target.value)} />
          <span className="mt-1 block text-[10px] text-stone-500">
            {post.body.trim().split(/\s+/).filter(Boolean).length} words — guides of 800+ words tend to rank best.
          </span>
        </Field>
      </Section>

      <Section title="Cover image" description="Shown on the blog card, at the top of the article and in social shares." appearsOn="Blog list, article header, Open Graph card">
        <div className="flex flex-wrap items-start gap-4">
          {post.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.coverImage.src} alt="" className="h-28 w-48 rounded-xl border border-white/10 object-cover" />
          ) : (
            <div className="flex h-28 w-48 items-center justify-center rounded-xl border border-dashed border-white/15 text-xs text-stone-500">No cover</div>
          )}
          <div className="min-w-[14rem] flex-1 space-y-3">
            <button type="button" onClick={() => { setUploadFor("cover"); fileRef.current?.click(); }} className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white hover:bg-white/10">
              <ImagePlus className="size-3.5" /> Upload cover
            </button>
            <Field label="Image description (alt text)" description="Describe what is in the photo — used by screen readers and image search.">
              <input
                className={input}
                value={post.coverImage?.alt ?? ""}
                disabled={!post.coverImage}
                onChange={(e) => post.coverImage && set("coverImage", { ...post.coverImage, alt: e.target.value })}
              />
            </Field>
          </div>
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
      </Section>

      <Section title="Search (SEO)" description="What Google shows for this post. Leave blank to use the title and summary." appearsOn="Search results, browser tab, social cards">
        <Field label="Search title" optional>
          <input className={input} value={seoTitle} onChange={(e) => set("seo", { ...post.seo, title: e.target.value })} placeholder={post.title} />
          <span className={`mt-1 block text-[10px] ${range(seoTitle.length || post.title.length, 30, 60)}`}>{seoTitle.length || post.title.length} / 60 characters (30–60 is ideal)</span>
        </Field>
        <Field label="Search description" optional>
          <textarea className={input} rows={3} value={seoDesc} onChange={(e) => set("seo", { ...post.seo, description: e.target.value })} placeholder={post.excerpt} />
          <span className={`mt-1 block text-[10px] ${range(seoDesc.length || post.excerpt.length, 110, 160)}`}>{seoDesc.length || post.excerpt.length} / 160 characters (110–160 is ideal)</span>
        </Field>
        <Field label="Web address (slug)" description="Lowercase words joined by dashes. Keep it short and include the main keyword. Avoid changing it after publishing.">
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500">/blog/</span>
            <input className={input} value={post.slug} onChange={(e) => set("slug", e.target.value)} placeholder="auto from title" />
          </div>
        </Field>
      </Section>

      <Section title="Details" description="Organisation and internal links.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category">
            <input className={input} value={post.category} onChange={(e) => set("category", e.target.value)} />
          </Field>
          <Field label="Author name">
            <input className={input} value={post.author} onChange={(e) => set("author", e.target.value)} />
          </Field>
        </div>
        <Field label="Tags" description="Comma separated, e.g. snorkelling, ras mohamed, red sea">
          <input className={input} value={tagText} onChange={(e) => setTagText(e.target.value)} />
        </Field>
        <Field label="Trips to promote" description="Tick the tours this post is about. They appear as a bookable block under the article and pass ranking strength to those pages.">
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-white/10 bg-black/20 p-3">
            {tours.map((t) => (
              <label key={t.slug} className="flex items-center gap-2 text-xs text-stone-300">
                <input
                  type="checkbox"
                  checked={post.relatedTours.includes(t.slug)}
                  onChange={(e) =>
                    set("relatedTours", e.target.checked ? [...post.relatedTours, t.slug] : post.relatedTours.filter((s) => s !== t.slug))
                  }
                />
                {t.title}
              </label>
            ))}
          </div>
        </Field>
      </Section>
    </div>
  );
}
