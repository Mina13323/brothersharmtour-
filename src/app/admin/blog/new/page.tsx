import BlogEditor from "@/components/admin/BlogEditor";
import { requirePermission } from "@/lib/auth";
import { publishedTours } from "@/lib/store/repo";
import type { BlogPostRecord } from "@/lib/store/types";

export const dynamic = "force-dynamic";

export default async function AdminNewPostPage() {
  const session = await requirePermission("blog");
  const ts = new Date().toISOString();
  const draft: BlogPostRecord = {
    id: "",
    slug: "",
    title: "",
    excerpt: "",
    body: "",
    coverImage: null,
    category: "Travel tips",
    tags: [],
    author: session.isAdmin ? "Brother Sharm Tour" : session.name,
    relatedTours: [],
    status: "draft",
    createdAt: ts,
    updatedAt: ts,
  };
  const tours = publishedTours().map((t) => ({ slug: t.slug, title: t.title }));
  return <BlogEditor initialPost={draft} tours={tours} isNew />;
}
