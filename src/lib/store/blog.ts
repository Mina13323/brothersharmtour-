/**
 * Blog repository — posts live in the `blog` collection of the CMS store.
 * Only `published` posts are ever public; drafts stay in the CMS.
 */

import "server-only";

import { randomUUID } from "node:crypto";

import { slugify } from "@/lib/utils";
import { loadDb, updateDb } from "./db";
import type { BlogPostRecord } from "./types";

export function allPosts(): BlogPostRecord[] {
  return (loadDb().blog ?? [])
    .slice()
    .sort((a, b) => (b.publishedAt ?? b.updatedAt).localeCompare(a.publishedAt ?? a.updatedAt));
}

export function publishedPosts(): BlogPostRecord[] {
  return allPosts().filter((p) => p.status === "published");
}

export function postBySlug(slug: string): BlogPostRecord | undefined {
  return (loadDb().blog ?? []).find((p) => p.slug === slug && p.status === "published");
}

export function postById(id: string): BlogPostRecord | undefined {
  return (loadDb().blog ?? []).find((p) => p.id === id);
}

export function postSlugTaken(slug: string, exceptId?: string): boolean {
  return (loadDb().blog ?? []).some((p) => p.slug === slug && p.id !== exceptId);
}

/** Minutes to read, at ~200 words per minute. */
export function readingMinutes(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export type BlogInput = Partial<
  Pick<
    BlogPostRecord,
    "title" | "slug" | "excerpt" | "body" | "coverImage" | "category" | "tags" | "author" | "relatedTours" | "status" | "seo"
  >
>;

/** Creates a post (no `id`) or updates one. The slug is unique and stable once published. */
export function savePost(id: string | null, input: BlogInput, editor: string): BlogPostRecord | { error: string } {
  return updateDb((db) => {
    const posts = (db.blog ??= []);
    const existing = id ? posts.find((p) => p.id === id) : undefined;
    if (id && !existing) return { error: "Post not found." };

    const title = (input.title ?? existing?.title ?? "").trim();
    if (title.length < 3) return { error: "Title is required." };
    const slug = slugify(input.slug?.trim() || existing?.slug || title);
    if (!slug) return { error: "Slug is required." };
    if (posts.some((p) => p.slug === slug && p.id !== existing?.id)) {
      return { error: `Slug "${slug}" is already taken.` };
    }

    const ts = new Date().toISOString();
    const status = input.status ?? existing?.status ?? "draft";
    const record: BlogPostRecord = {
      id: existing?.id ?? randomUUID(),
      slug,
      title,
      excerpt: (input.excerpt ?? existing?.excerpt ?? "").trim(),
      body: input.body ?? existing?.body ?? "",
      coverImage: input.coverImage !== undefined ? input.coverImage : (existing?.coverImage ?? null),
      category: (input.category ?? existing?.category ?? "Travel tips").trim(),
      tags: input.tags ?? existing?.tags ?? [],
      author: (input.author ?? existing?.author ?? editor).trim(),
      relatedTours: input.relatedTours ?? existing?.relatedTours ?? [],
      status,
      seo: input.seo !== undefined ? input.seo : existing?.seo,
      publishedAt: existing?.publishedAt ?? (status === "published" ? ts : undefined),
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
      updatedBy: editor,
    };
    if (existing) posts[posts.indexOf(existing)] = record;
    else posts.push(record);
    return record;
  });
}

export function deletePost(id: string): boolean {
  return updateDb((db) => {
    const before = (db.blog ?? []).length;
    db.blog = (db.blog ?? []).filter((p) => p.id !== id);
    return db.blog.length < before;
  });
}
