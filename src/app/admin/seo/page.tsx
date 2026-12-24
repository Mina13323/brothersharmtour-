import SeoEditor, { type SeoRow } from "@/components/admin/SeoEditor";
import { requirePermission } from "@/lib/auth";
import { allPosts } from "@/lib/store/blog";
import { allPackages, allTours } from "@/lib/store/repo";

/** Search titles and descriptions — the SEO role's workspace. */

export const dynamic = "force-dynamic";

export default async function AdminSeoPage() {
  await requirePermission("seo");

  const tours: SeoRow[] = allTours().map((t) => ({
    kind: "tour",
    id: t.id,
    label: t.title,
    path: `/tours/${t.slug}`,
    title: t.seo?.title ?? "",
    description: t.seo?.description ?? "",
    fallbackTitle: t.title,
    fallbackDescription: t.summary,
  }));
  const packages: SeoRow[] = allPackages().map((p) => ({
    kind: "package",
    id: p.id,
    label: p.title,
    path: `/packages/${p.slug}`,
    title: p.seo?.title ?? "",
    description: p.seo?.description ?? "",
    fallbackTitle: p.title,
    fallbackDescription: p.tagline,
  }));
  const posts: SeoRow[] = allPosts().map((b) => ({
    kind: "blog",
    id: b.id,
    label: b.title,
    path: `/blog/${b.slug}`,
    title: b.seo?.title ?? "",
    description: b.seo?.description ?? "",
    fallbackTitle: b.title,
    fallbackDescription: b.excerpt,
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-white">Search (SEO)</h1>
        <p className="mt-1 text-sm text-stone-400">
          The title and description Google shows for each page. Aim for a 30–60 character title and a 110–160
          character description that includes the phrase travellers search for. Blank fields fall back to the grey text.
        </p>
      </header>
      <SeoEditor
        groups={[
          { heading: "Blog posts", rows: posts },
          { heading: "Tours", rows: tours },
          { heading: "Custom packages", rows: packages },
        ]}
      />
    </div>
  );
}
