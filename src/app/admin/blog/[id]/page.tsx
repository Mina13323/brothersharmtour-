import { notFound } from "next/navigation";

import BlogEditor from "@/components/admin/BlogEditor";
import { requirePermission } from "@/lib/auth";
import { postById } from "@/lib/store/blog";
import { publishedTours } from "@/lib/store/repo";

export const dynamic = "force-dynamic";

export default async function AdminEditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("blog");
  const { id } = await params;
  const post = postById(id);
  if (!post) notFound();
  const tours = publishedTours().map((t) => ({ slug: t.slug, title: t.title }));
  return <BlogEditor initialPost={post} tours={tours} />;
}
