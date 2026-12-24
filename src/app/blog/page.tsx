import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { buildMetadata } from "@/lib/seo";
import { Hero } from "@/components/Hero";
import { Breadcrumbs, CTASection } from "@/components/sections";
import { publishedPosts, readingMinutes } from "@/lib/store/blog";
import { getSiteView } from "@/lib/siteview";
import { media } from "@/lib/media";
import { getServerT } from "@/lib/i18n/server";

/** Travel guides and tips from the Brother Sharm Tour team. */

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  fallbackTitle: "Sharm El Sheikh Travel Blog — Guides & Tips",
  fallbackDescription:
    "Practical guides for Sharm El Sheikh and Cairo: the best Red Sea snorkelling spots, desert safari tips, day-trip planning and what to pack, written by local guides.",
  path: "/blog",
  image: media.sharmHero,
});

export default async function BlogIndexPage() {
  await getSiteView();
  const tr = await getServerT();
  const posts = publishedPosts();
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? "https://brothersharmtour.com";

  const schema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "Brother Sharm Tour Travel Blog",
    url: `${url}/blog`,
    blogPost: posts.slice(0, 20).map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `${url}/blog/${p.slug}`,
      datePublished: p.publishedAt,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <Hero
        variant="card"
        image={media.sharmHero}
        size="short"
        eyebrow={tr("blog_eyebrow", "Travel blog")}
        title={tr("blog_title", "Guides from the Red Sea")}
        subtitle={tr("blog_subtitle", "Local advice on Sharm El Sheikh, Sinai and Cairo — written by the guides who run the trips.")}
        showWave
      />

      <section className="band">
        <div className="shell">
          <Breadcrumbs
            items={[
              { label: tr("nav_home", "Home"), href: "/" },
              { label: tr("nav_blog", "Blog") },
            ]}
          />

          {posts.length === 0 ? (
            <p className="mt-10 text-stone">{tr("blog_empty", "New guides are on the way — check back soon.")}</p>
          ) : (
            <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((p, i) => (
                <li key={p.id}>
                  <Link href={`/blog/${p.slug}`} className="group block h-full overflow-hidden rounded-3xl border border-sand/80 bg-paper shadow-xs transition-shadow hover:shadow-md">
                    <div className="relative aspect-[16/10] overflow-hidden bg-sand">
                      <Image
                        src={(p.coverImage ?? media.sharmHero).src}
                        alt={p.coverImage?.alt ?? p.title}
                        fill
                        sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                        priority={i < 3}
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-6">
                      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-reef">{p.category}</p>
                      <h2 className="mt-2 text-xl font-semibold leading-snug text-ink">{p.title}</h2>
                      <p className="mt-3 line-clamp-3 text-[0.95rem] text-stone">{p.excerpt}</p>
                      <p className="mt-4 text-[0.75rem] text-stone">
                        <time dateTime={p.publishedAt}>
                          {new Date(p.publishedAt ?? p.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        </time>
                        {" · "}
                        {readingMinutes(p.body)} {tr("blog_min_read", "min read")}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <CTASection />
    </>
  );
}
