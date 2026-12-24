import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buildMetadata } from "@/lib/seo";
import { Breadcrumbs, CTASection } from "@/components/sections";
import { Markdown } from "@/components/Markdown";
import { postBySlug, publishedPosts, readingMinutes } from "@/lib/store/blog";
import { reviewTargetBySlug } from "@/lib/store/repo";
import { getSiteView } from "@/lib/siteview";
import { media } from "@/lib/media";
import { getServerT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://brothersharmtour.com";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = postBySlug(slug);
  if (!post) return { title: "Post not found", robots: { index: false } };
  return buildMetadata({
    seo: post.seo,
    fallbackTitle: post.title,
    fallbackDescription: post.excerpt,
    path: `/blog/${post.slug}`,
    image: post.coverImage ?? media.sharmHero,
  });
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await getSiteView();
  const tr = await getServerT();
  const post = postBySlug(slug);
  if (!post) notFound();

  const cover = post.coverImage ?? media.sharmHero;
  const abs = (src: string) => (/^https?:\/\//.test(src) ? src : `${SITE_URL}${src}`);
  const related = post.relatedTours
    .map((s) => reviewTargetBySlug(s))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  const more = publishedPosts().filter((p) => p.id !== post.id).slice(0, 3);

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${SITE_URL}/blog/${post.slug}#post`,
        headline: post.title,
        description: post.seo?.description || post.excerpt,
        image: [abs(cover.src)],
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        author: { "@type": "Person", name: post.author },
        publisher: { "@type": "Organization", name: "Brother Sharm Tour Egypt", url: SITE_URL },
        mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
        articleSection: post.category,
        keywords: post.tags.join(", ") || undefined,
        wordCount: post.body.trim().split(/\s+/).filter(Boolean).length,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: tr("nav_home", "Home"), item: SITE_URL },
          { "@type": "ListItem", position: 2, name: tr("nav_blog", "Blog"), item: `${SITE_URL}/blog` },
          { "@type": "ListItem", position: 3, name: post.title, item: `${SITE_URL}/blog/${post.slug}` },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />

      <article className="band pt-28 md:pt-32">
        <div className="shell max-w-3xl">
          <Breadcrumbs
            items={[
              { label: tr("nav_home", "Home"), href: "/" },
              { label: tr("nav_blog", "Blog"), href: "/blog" },
              { label: post.title },
            ]}
          />
          <p className="mt-8 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-reef">{post.category}</p>
          <h1 className="display mt-3 text-[clamp(2rem,1.2rem+3vw,3.5rem)] leading-tight text-ink">{post.title}</h1>
          <p className="mt-4 text-[0.85rem] text-stone">
            {post.author} ·{" "}
            <time dateTime={post.publishedAt}>
              {new Date(post.publishedAt ?? post.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
            </time>{" "}
            · {readingMinutes(post.body)} {tr("blog_min_read", "min read")}
          </p>

          <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-3xl bg-sand">
            <Image src={cover.src} alt={cover.alt || post.title} fill priority sizes="(min-width:768px) 768px, 100vw" className="object-cover" />
          </div>

          <div className="mt-10">
            <Markdown source={post.body} />
          </div>

          {post.tags.length ? (
            <ul className="mt-10 flex flex-wrap gap-2">
              {post.tags.map((t) => (
                <li key={t} className="rounded-pill border border-sand px-3 py-1 text-[0.75rem] text-stone">#{t}</li>
              ))}
            </ul>
          ) : null}

          {related.length ? (
            <aside className="mt-12 rounded-3xl border border-sand/80 bg-paper p-6">
              <h2 className="text-lg font-semibold text-ink">{tr("blog_book_these", "Trips mentioned in this guide")}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {related.map((t) => (
                  <li key={t.slug}>
                    <Link href={t.href} className="flex items-center gap-3 rounded-2xl border border-sand/80 p-3 transition-shadow hover:shadow-sm">
                      {t.image ? (
                        <span className="relative size-16 shrink-0 overflow-hidden rounded-xl">
                          <Image src={t.image.src} alt={t.image.alt} fill sizes="64px" className="object-cover" />
                        </span>
                      ) : null}
                      <span className="text-[0.95rem] font-semibold text-ink">{t.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          ) : null}
        </div>
      </article>

      {more.length ? (
        <section className="band pt-0">
          <div className="shell max-w-3xl">
            <h2 className="text-lg font-semibold text-ink">{tr("blog_more", "More guides")}</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-3">
              {more.map((p) => (
                <li key={p.id}>
                  <Link href={`/blog/${p.slug}`} className="block rounded-2xl border border-sand/80 p-4 text-[0.95rem] font-semibold text-ink transition-shadow hover:shadow-sm">
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <CTASection />
    </>
  );
}
