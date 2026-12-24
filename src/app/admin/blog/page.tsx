import Link from "next/link";
import { Plus } from "lucide-react";

import { requirePermission } from "@/lib/auth";
import { allPosts } from "@/lib/store/blog";

export const dynamic = "force-dynamic";

export default async function AdminBlogPage() {
  await requirePermission("blog");
  const posts = allPosts();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Blog</h1>
          <p className="mt-1 text-sm text-stone-400">
            Travel guides that bring search traffic to the site. Drafts stay private until you publish.
          </p>
        </div>
        <Link href="/admin/blog/new" className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-4 py-2 text-xs font-bold text-black hover:bg-teal-400">
          <Plus className="size-3.5" /> New post
        </Link>
      </header>

      {posts.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-[#101c1f] p-8 text-center text-sm text-stone-400">
          No posts yet. Write the first one — a guide to your most popular trip is a great start.
        </p>
      ) : (
        <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10 bg-[#101c1f]">
          {posts.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/blog/${p.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-white/5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{p.title}</p>
                  <p className="mt-0.5 text-[11px] text-stone-500">
                    /blog/{p.slug} · {p.category} · by {p.author} · updated {new Date(p.updatedAt).toLocaleDateString("en-GB")}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${p.status === "published" ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>
                  {p.status}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
