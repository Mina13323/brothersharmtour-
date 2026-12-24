import "server-only";

import type { MediaImage } from "@/lib/types";
import type { BlogInput } from "./blog";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);

/** Only local, same-origin image paths or https URLs are accepted as cover images. */
function cover(v: unknown): MediaImage | null | undefined {
  if (v === null) return null;
  if (!v || typeof v !== "object") return undefined;
  const { src, alt } = v as { src?: unknown; alt?: unknown };
  if (typeof src !== "string" || !/^(\/(?!\/)|https:\/\/)/.test(src) || src.includes("..")) return undefined;
  return { src, alt: typeof alt === "string" ? alt.slice(0, 200) : "" } as MediaImage;
}

/** Whitelists and bounds an untrusted request body into a BlogInput. */
export function parseBlogInput(body: Record<string, unknown>): BlogInput {
  const seo = body.seo && typeof body.seo === "object" ? (body.seo as Record<string, unknown>) : undefined;
  return {
    title: str(body.title, 160),
    slug: str(body.slug, 120),
    excerpt: str(body.excerpt, 400),
    body: str(body.body, 100_000),
    category: str(body.category, 60),
    author: str(body.author, 80),
    coverImage: cover(body.coverImage),
    tags: Array.isArray(body.tags)
      ? body.tags.filter((t): t is string => typeof t === "string").map((t) => t.trim().slice(0, 40)).filter(Boolean).slice(0, 12)
      : undefined,
    relatedTours: Array.isArray(body.relatedTours)
      ? body.relatedTours.filter((t): t is string => typeof t === "string").slice(0, 8)
      : undefined,
    status: body.status === "published" ? "published" : body.status === "draft" ? "draft" : undefined,
    seo: seo
      ? { title: str(seo.title, 120) || undefined, description: str(seo.description, 320) || undefined }
      : undefined,
  };
}
