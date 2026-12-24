import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { buildMetadata } from "@/lib/seo";
import { Hero } from "@/components/Hero";
import { Reveal } from "@/components/Reveal";
import { Breadcrumbs, CTASection } from "@/components/sections";
import { BookButton } from "@/components/BookingProvider";
import { publishedPackages, localizePackage, reviewStats } from "@/lib/store/repo";
import { getSiteView } from "@/lib/siteview";
import { translatorFor } from "@/lib/i18n/server";
import { money } from "@/lib/utils";
import { destinationName } from "@/lib/store/labels";
import { media } from "@/lib/media";

/**
 * Custom multi-day packages, rendered in the tour design language and driven
 * entirely by the CMS (drafts never appear).
 */

export const metadata: Metadata = buildMetadata({
  fallbackTitle: "Multi-Day Egypt Packages",
  fallbackDescription:
    "Curated multi-day itineraries from Brother Sharm Tour — Red Sea and Cairo combined, with hotel transfers, guides and pay-on-the-day booking.",
  path: "/packages",
  image: media.sharmHero,
});

export default async function PackagesPage() {
  const { currency, lang } = await getSiteView();
  const tr = translatorFor(lang);
  const packages = publishedPackages().map((p) => localizePackage(p, lang));

  return (
    <>
      <Hero
        variant="card"
        image={media.cairoGallery?.[0] ?? media.sharmHero}
        size="short"
        eyebrow={tr("pk_eyebrow", "Custom packages")}
        title={tr("pk_title", "Egypt, one trip at a time")}
        subtitle={tr("pk_subtitle", "Multi-day itineraries that combine the Red Sea, the Sinai and Cairo — planned with the same team that runs our day tours.")}
        showWave
      >
        <BookButton className="btn btn-primary">{tr("ask_us_to_plan", "Ask us to plan it")}</BookButton>
      </Hero>

      <section className="band">
        <div className="shell">
          <Breadcrumbs items={[
              { label: tr("nav_home", "Home"), href: "/" },
              { label: tr("nav_packages", "Packages") },
            ]} />

          {packages.length === 0 ? (
            <div className="mt-14 rounded-[2rem] border border-sand/80 bg-paper-warm/60 p-10 text-center">
              <h2 className="font-display text-2xl text-ink">{tr("packages_empty", "Packages are being written")}</h2>
              <p className="mx-auto mt-3 max-w-md text-stone leading-relaxed">
                {tr("packages_empty_body", "We\u2019re preparing multi-day itineraries and will publish them here. In the meantime, any day tour can be combined — message us and we\u2019ll build a plan around your dates.")}
              </p>
              <Link href="/tours" className="btn btn-primary mt-6">
                {tr("browse_day_tours", "Browse day tours")}
              </Link>
            </div>
          ) : (
            <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg, i) => {
                const price = money(pkg.priceFrom, currency, pkg.priceOverrides, lang, pkg.currency);
                const effectiveChildPrice =
                  pkg.childPrice !== null && pkg.childPrice !== undefined
                    ? pkg.childPrice
                    : pkg.priceFrom !== null && pkg.priceFrom !== undefined
                      ? Math.round(pkg.priceFrom * 0.8)
                      : null;
                const childPrice = effectiveChildPrice !== null ? money(effectiveChildPrice, currency, undefined, lang, pkg.currency) : null;
                const effectiveInfantPrice = pkg.infantPrice ?? 0;
                const infantPrice =
                  effectiveInfantPrice === 0
                    ? "Free"
                    : money(effectiveInfantPrice, currency, undefined, lang, pkg.currency);
                const stats = reviewStats(pkg.slug);
                return (
                  <Reveal key={pkg.slug} delay={i * 70}>
                    <article className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-sand/70 bg-paper shadow-[var(--shadow-lift)] transition-all duration-500 hover:shadow-[var(--shadow-panel)] hover:border-reef/30 hover:-translate-y-1">
                      <Link href={`/packages/${pkg.slug}`} className="relative block aspect-[3/2] overflow-hidden">
                        {pkg.coverImage ? (
                          <Image
                            src={pkg.coverImage.src}
                            alt={pkg.coverImage.alt}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 45vw, 30vw"
                            className="object-cover transition-transform duration-[900ms] group-hover:scale-[1.05]"
                          />
                        ) : null}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                        <span className="absolute left-3.5 top-3.5 rounded-pill bg-ink/85 px-3 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-white">
                          {pkg.duration}
                        </span>
                        {stats.average !== null ? (
                          <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-pill bg-paper/95 px-2.5 py-1 text-[0.6875rem] font-semibold text-ink shadow-xs">
                            <span className="text-sun" aria-hidden>★</span>
                            {stats.average.toFixed(1)}
                            <span className="font-normal text-stone">({stats.count})</span>
                          </span>
                        ) : null}
                        <span className="absolute bottom-3.5 right-3.5 rounded-pill bg-paper/95 px-2.5 py-1 text-[0.6875rem] font-semibold text-ink">
                          {destinationName(pkg.destination, lang)}
                        </span>
                      </Link>
                      <div className="flex grow flex-col p-5">
                        <h3 className="font-display text-[1.35rem] leading-tight transition-colors group-hover:text-reef">
                          <Link href={`/packages/${pkg.slug}`}>{pkg.title}</Link>
                        </h3>
                        <p className="mt-2 line-clamp-2 text-[0.8125rem] leading-relaxed text-stone">
                          {pkg.tagline}
                        </p>
                        <div className="mt-auto flex items-end justify-between pt-5">
                          <div>
                            {price ? (
                              <div>
                                <span className="block text-[0.625rem] uppercase tracking-[0.18em] text-stone">
                                  from
                                </span>
                                <div className="flex flex-col">
                                  <span className="font-display text-[1.45rem] leading-none text-ink font-bold">
                                    {price}
                                  </span>
                                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[0.75rem]">
                                    {childPrice ? (
                                      <span className="flex items-baseline gap-1 text-reef-deep font-semibold">
                                        <span className="text-stone text-[0.65rem] uppercase tracking-wider">{tr("price_child_short", "Child")}:</span>
                                        <span>{childPrice}</span>
                                      </span>
                                    ) : null}
                                    <span className="flex items-baseline gap-1 font-semibold text-emerald-700">
                                      <span className="text-stone text-[0.65rem] uppercase tracking-wider">{tr("price_infant_short", "Infant")}:</span>
                                      {effectiveInfantPrice === 0 ? (
                                        <span className="rounded-full bg-emerald-600/10 px-1.5 py-0.2 text-[0.6875rem] font-bold text-emerald-700">
                                          {tr("free", "Free")}
                                        </span>
                                      ) : (
                                        <span>{infantPrice}</span>
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <span className="text-[0.8125rem] font-semibold uppercase tracking-[0.1em] text-reef">
                                {tr("price_on_request", "Price on request")}
                              </span>
                            )}
                          </div>
                          <Link
                            href={`/packages/${pkg.slug}`}
                            className="btn btn-primary btn-sm shrink-0 shadow-xs cursor-pointer"
                          >
                            {tr("details", "Details")} →
                          </Link>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <CTASection
        image={media.superSafari.hero}
        title={tr("pk_cta_title", "Want something bespoke?")}
        text={tr("pk_cta_text", "Tell us your dates and what you want to see — we build private itineraries in the same style.")}
      />
    </>
  );
}
