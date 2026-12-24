import type { MetadataRoute } from "next";
import { publishedPosts } from "@/lib/store/blog";
import {
  activeDestinations,
  activeExperiences,
  publishedPackages,
  publishedTours,
} from "@/lib/store/repo";

/** Rendered per request so newly published tours, packages and blog posts are listed immediately. */
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://brothersharmtour.com";
  const url = (path: string) => `${base}${path}`;
  const destinations = activeDestinations();
  const experiences = activeExperiences();
  const tours = publishedTours();
  const packages = publishedPackages();

  /* Only canonical, indexable URLs belong here. /book is a transactional
     form marked noindex, so listing it would invite crawl waste. */
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: url("/"), changeFrequency: "weekly", priority: 1 },
    { url: url("/tours"), changeFrequency: "weekly", priority: 0.9 },
    { url: url("/packages"), changeFrequency: "weekly", priority: 0.9 },
    { url: url("/destinations"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/experiences"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/about"), changeFrequency: "yearly", priority: 0.5 },
    { url: url("/contact"), changeFrequency: "yearly", priority: 0.5 },
    { url: url("/faq"), changeFrequency: "monthly", priority: 0.5 },
    { url: url("/reviews"), changeFrequency: "weekly", priority: 0.6 },
    { url: url("/blog"), changeFrequency: "weekly", priority: 0.7 },
  ];

  return [
    ...staticRoutes,
    ...destinations.map((d) => ({
      url: url(`/destinations/${d.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.85,
    })),
    ...experiences.map((e) => ({
      url: url(`/experiences/${e.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...tours.map((t) => ({
      url: url(`/tours/${t.slug}`),
      lastModified: new Date(t.updatedAt),
      changeFrequency: "monthly" as const,
      priority: t.featured ? 0.8 : 0.6,
    })),
    ...publishedPosts().map((p) => ({
      url: url(`/blog/${p.slug}`),
      lastModified: new Date(p.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...packages.map((p) => ({
      url: url(`/packages/${p.slug}`),
      lastModified: new Date(p.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
