import type { Metadata } from "next";
import Link from "next/link";

import { buildMetadata } from "@/lib/seo";
import { Hero } from "@/components/Hero";
import { Breadcrumbs } from "@/components/sections";
import { ReviewPhoto } from "@/components/ReviewPhoto";
import { approvedReviews, reviewTargetBySlug } from "@/lib/store/repo";
import { getSiteView } from "@/lib/siteview";
import { media } from "@/lib/media";
import { getServerT } from "@/lib/i18n/server";

/** Every approved customer review — the full list behind the homepage carousel. */

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  fallbackTitle: "Customer Reviews — Brother Sharm Tour",
  fallbackDescription:
    "Read every verified customer review of our Sharm El Sheikh trips and packages, published exactly as written.",
  path: "/reviews",
  image: media.sharmHero,
});

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ trip?: string }>;
}) {
  const { trip } = await searchParams;
  await getSiteView(); // hydrates the store from Supabase first
  const tr = await getServerT();

  const all = approvedReviews();
  const reviews = trip ? all.filter((r) => r.tourSlug === trip) : all;
  const average = reviews.length
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
    : null;
  const target = trip ? reviewTargetBySlug(trip) : undefined;

  return (
    <>
      <Hero
        variant="card"
        image={media.whiteIsland.hero}
        size="short"
        eyebrow={tr("review_page_eyebrow", "Reviews")}
        title={target ? target.title : tr("reviews_all_title", "What our travellers say")}
        subtitle={tr("review_page_subtitle", "We publish customer reviews exactly as they are written — no editing, no invented ratings.")}
        showWave
      />

      <section className="band">
        <div className="shell max-w-4xl">
          <Breadcrumbs
            items={[
              { label: tr("nav_home", "Home"), href: "/" },
              { label: tr("reviews_all_crumb", "All reviews") },
            ]}
          />

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <p className="text-[0.95rem] text-ink">
              {average !== null ? (
                <>
                  <span className="text-sun" aria-hidden>★</span>{" "}
                  <strong>{average.toFixed(1)}</strong>
                  <span className="text-stone"> · {reviews.length} {reviews.length === 1 ? "review" : "reviews"}</span>
                </>
              ) : (
                <span className="text-stone">{tr("reviews_none_yet", "No reviews yet.")}</span>
              )}
              {target ? (
                <>
                  {" "}
                  <Link href="/reviews" className="ml-2 text-[0.85rem] text-reef underline underline-offset-4">
                    {tr("reviews_show_all", "Show all reviews")}
                  </Link>
                </>
              ) : null}
            </p>
            <Link
              href={trip ? `/review?tour=${trip}` : "/review"}
              className="text-[0.85rem] font-semibold text-reef underline-offset-4 hover:underline"
            >
              {tr("action_write_review", "Write a review")} →
            </Link>
          </div>

          <ul className="mt-6 flex flex-col gap-4">
            {reviews.map((r) => {
              const rt = r.tourSlug ? reviewTargetBySlug(r.tourSlug) : undefined;
              return (
                <li key={r.id} className="rounded-3xl border border-sand/80 bg-paper p-6 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-ink">
                      {r.name}
                      {r.country ? <span className="font-normal text-stone"> · {r.country}</span> : null}
                    </p>
                    <span className="flex items-center gap-2 text-[0.75rem] text-stone">
                      <span className="text-sun" aria-hidden>{"★".repeat(r.rating)}</span>
                      {r.verified ? `· ${tr("verified_booking", "verified booking")}` : ""}
                      <time dateTime={r.publishedAt ?? r.submittedAt}>
                        · {new Date(r.publishedAt ?? r.submittedAt).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
                      </time>
                    </span>
                  </div>
                  {rt ? (
                    <Link href={rt.href} className="mt-1 inline-block text-[0.8rem] text-reef underline-offset-4 hover:underline">
                      {rt.kind === "package" ? `${tr("badge_package", "Package")} · ` : ""}
                      {rt.title}
                    </Link>
                  ) : null}
                  {r.title ? <p className="mt-2 font-display text-[1.05rem] text-ink">{r.title}</p> : null}
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-stone">{r.body}</p>
                  {r.photos.length ? (
                    <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
                      {r.photos.map((src) => (
                        <ReviewPhoto key={src} src={src} alt={`${r.name} review photo`} />
                      ))}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
