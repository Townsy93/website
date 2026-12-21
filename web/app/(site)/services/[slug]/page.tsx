import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { pageMeta } from "@/lib/ogImage";
import { findRedirect } from "@/lib/redirects";
import { client } from "@/sanity/client";
import { sanityFetch } from "@/sanity/fetch";
import {
  SERVICE_QUERY,
  SERVICE_SLUGS_QUERY,
  SITE_SETTINGS_QUERY,
} from "@/sanity/queries";
import { PartnerBadge } from "@/components/ui/PartnerBadge";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmphasisedHeading } from "@/components/ui/Marker";
import { Icon } from "@/components/ui/Icon";
import { QuoteMark } from "@/components/ui/QuoteMark";
import { SanityImage } from "@/components/ui/SanityImage";
import { CaseFeature } from "@/components/modules/CaseFeature";
import { CtaBanner } from "@/components/modules/CtaBanner";
import { FaqAccordion } from "@/components/modules/FaqAccordion";
import { formatDate } from "@/components/modules/postCard";
import { BenefitsBand } from "@/components/modules/BenefitsBand";
import { PricingSection } from "@/components/modules/PricingSection";
import { LeafCorners } from "@/components/ui/LeafCorners";
import { breadcrumbJsonLd, FaqJsonLd, JsonLd } from "@/components/seo/JsonLd";
import { SITE_URL } from "@/lib/site";
import { resolveVideoPoster } from "@/lib/vimeoPoster";

export const revalidate = 3600;

export async function generateStaticParams() {
  const slugs = await client.fetch(SERVICE_SLUGS_QUERY);
  // revops-retainers has a bespoke static route, which Next prefers over
  // this template — no point prerendering an unreachable copy here.
  return slugs
    .filter((slug) => slug !== "revops-retainers")
    .map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await sanityFetch(SERVICE_QUERY, { slug });
  return {
    title: service?.seo?.metaTitle ?? service?.title ?? "Service",
    description: service?.seo?.metaDescription ?? service?.shortDescription ?? undefined,
    ...pageMeta(`/services/${slug}`, service?.seo),
    // An unbuilt page still holds placeholder copy, so it is noindexed the
    // same way an unbuilt industry is. follow stays true: the links out of
    // it are real, only the wording is not.
    ...(service?.seo?.noIndex || !service?.pageBuilt
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

export default async function ServicePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [service, settings] = await Promise.all([
    sanityFetch(SERVICE_QUERY, { slug }),
    sanityFetch(SITE_SETTINGS_QUERY),
  ]);
  if (!service) {
    // A retired slug redirects rather than 404ing — the old URL keeps its
    // inbound links, and losing them is the usual cost of a rename.
    const moved = await findRedirect(`/services/${slug}`);
    // 308 for a permanent move, so ranking passes to the new URL. A 307
    // tells search engines the move is temporary and passes nothing, which
    // would defeat the point of recording the redirect at all.
    if (moved) {
      if (moved.permanent) permanentRedirect(moved.to);
      redirect(moved.to);
    }
    notFound();
  }

  const caseVideoPoster = await resolveVideoPoster(
    service.caseStudy?.videoStill,
    service.caseStudy?.videoUrl,
  );

  // The shared table wins; the inline block is only a fallback for services
  // not yet moved across.
  const pricingSource = service.pricingTable ?? service.pricing;
  const pricingConfirmed = Boolean(pricingSource?.confirmed);
  const hasHeroImage = Boolean(service.hero?.image?.asset);
  const tiers = pricingConfirmed ? (pricingSource?.tiers ?? []) : [];

  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.title,
    description: service.shortDescription,
    url: `${SITE_URL}/services/${slug}`,
    provider: { "@id": `${SITE_URL}/#organization` },
    areaServed: ["NZ", "AU"],
    ...(pricingConfirmed && tiers.length > 0
      ? {
          // Only tiers with a real number. An Offer without a price is
          // invalid structured data and Google flags the whole block.
          offers: tiers
            .filter((tier) => !tier.custom && typeof tier.price === "number")
            .map((tier) => ({
              "@type": "Offer",
              name: tier.name,
              price: tier.price,
              priceCurrency: "NZD",
            })),
        }
      : {}),
  };

  return (
    <>
      <JsonLd data={serviceJsonLd} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Services", url: `${SITE_URL}/services` },
          { name: service.title ?? slug, url: `${SITE_URL}/services/${slug}` },
        ])}
      />
      {/* Hero — breadcrumb left-aligned like the case study page (the
          designer's consistency note), stage badge removed ("the category
          becomes confusing"). Centred by default; splits to text-left with
          the photo on the right when hero.image is set, which is the
          retainers hero's layout made available to any service. No
          placeholder in the empty case: the image slot simply isn't there,
          so services without a photo keep the centred hero they have now
          rather than gaining a grey box. */}
      <section className="bg-deep-blue text-white">
        <div className="mx-auto max-w-[90rem] px-6 pb-12 pt-20 sm:pb-20 sm:pt-28">
          <nav aria-label="Breadcrumb" className="text-caption text-white/50">
            <Link href="/services" className="text-sky-blue hover:underline">
              Services
            </Link>{" "}
            › <span className="text-white/80">{service.title}</span>
          </nav>
          <div
            className={
              hasHeroImage
                ? "grid items-center gap-14 pt-6 lg:grid-cols-[1.05fr_0.95fr]"
                : "mx-auto max-w-4xl pt-6 text-center"
            }
          >
            <div>
              <h1 className="text-pretty text-h1-mobile md:text-h1">
                <EmphasisedHeading
                  heading={service.hero?.heading ?? service.title ?? ""}
                  phrase={service.hero?.emphasisPhrase}
                  markerStyle={service.hero?.markerStyle}
                  color="deep-orange"
                />
              </h1>
              {(service.hero?.subheading ?? service.shortDescription) && (
                <p
                  className={`mt-6 max-w-xl text-body-lg text-white/70 ${
                    hasHeroImage ? "" : "mx-auto"
                  }`}
                >
                  {service.hero?.subheading ?? service.shortDescription}
                </p>
              )}
              <div
                className={`mt-8 flex flex-wrap gap-3 ${
                  hasHeroImage ? "" : "justify-center"
                }`}
              >
                {service.hero?.primaryCta?.href && (
                  <ButtonLink
                    href={service.hero.primaryCta.href}
                    variant="orange"
                  >
                    {service.hero.primaryCta.label}
                  </ButtonLink>
                )}
                {service.hero?.secondaryCta?.href && (
                  <ButtonLink
                    href={service.hero.secondaryCta.href}
                    variant="ghost-light"
                  >
                    {service.hero.secondaryCta.label}
                  </ButtonLink>
                )}
              </div>
              {pricingConfirmed && service.heroMeta && (
                <p className="mt-6 text-caption text-white/55">
                  {service.heroMeta}
                </p>
              )}
              {/* Under the intro copy rather than in the breadcrumb row: at
                  badge size it was unreadable up there, and its height pushed
                  the hero down. Centred with the text when there is no photo. */}
              <PartnerBadge
                className={hasHeroImage ? "mt-8" : "mx-auto mt-8 text-left"}
              />
            </div>
            {hasHeroImage && (
              <SanityImage
                image={service.hero?.image}
                width={540}
                height={420}
                className="h-64 w-full rounded-2xl object-cover lg:h-96"
              />
            )}
          </div>
        </div>
      </section>

      {/* Service intro — image beside text, per the designer's pass ("a
          small intro into the service before jumping into pain points").
          The eyebrow is Deep Blue caps, not the mock's orange: orange text
          on white fails AA and Sean has not overridden this spot. */}
      {service.introBody && (
        <section className="bg-white">
          <div className="mx-auto grid max-w-[90rem] items-center gap-12 px-6 py-14 sm:py-24 lg:grid-cols-[0.9fr_1.1fr]">
            {/* One tall photo, or two when a second is set. Side by side on
                a phone rather than stacked: two full-width photos one above
                the other is a long scroll past the same room twice. They
                stack again at lg, where they sit in a column beside the
                copy. */}
            {service.introImageSecond ? (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-1 lg:gap-5">
                <SanityImage
                  image={service.introImage}
                  width={520}
                  height={340}
                  className="h-32 w-full rounded-2xl object-cover sm:h-44 lg:h-64"
                  placeholderLabel="Client + Zippily photo"
                />
                <SanityImage
                  image={service.introImageSecond}
                  width={520}
                  height={340}
                  className="h-32 w-full rounded-2xl object-cover sm:h-44 lg:h-64"
                  placeholderLabel="Zippily at work"
                />
              </div>
            ) : (
              <SanityImage
                image={service.introImage}
                width={520}
                height={440}
                className="h-72 w-full rounded-2xl object-cover lg:h-100"
                placeholderLabel="Client + Zippily photo"
              />
            )}
            <div>
              {service.introEyebrow && (
                <p className="text-caption font-semibold uppercase tracking-[0.1em] text-deep-blue-80">
                  {service.introEyebrow}
                </p>
              )}
              {service.introHeading && (
                <h2 className="mt-3 text-h2 text-deep-blue">
                  {service.introHeading}
                </h2>
              )}
              <div className="mt-6 flex max-w-xl flex-col gap-4 text-body text-deep-blue-80">
                {service.introBody
                  .split(/\n\s*\n/)
                  .map((part) => part.trim())
                  .filter(Boolean)
                  .map((part) => (
                    <p key={part.slice(0, 40)}>{part}</p>
                  ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* "Is this you?" pain points (M20) */}
      {(service.painPoints?.length ?? 0) > 0 && (
        <section className="bg-off-white-tan">
          <div className="mx-auto max-w-[90rem] px-6 py-14 sm:py-24">
            <h2 className="text-center text-h2">Sound familiar?</h2>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {service.painPoints?.map((point) => (
                <div
                  key={point._key}
                  className="rounded-xl bg-white p-7 shadow-sm"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-deep-blue">
                    <Icon name={point.icon} className="h-5 w-5 text-sky-blue" />
                  </span>
                  <h3 className="mt-4 text-h4">{point.title}</h3>
                  <p className="mt-2 text-body text-deep-blue-80">{point.text}</p>
                </div>
              ))}
            </div>
            {service.painPointsCloser && (
              <p className="mx-auto mt-10 max-w-xl text-center text-body-lg text-deep-blue-80">
                {service.painPointsCloser}
              </p>
            )}
            {/* Straight to the scoping chat while the pain is fresh — the
                designer's pass puts a solid CTA under the cards. */}
            <div className="mt-10 text-center">
              <ButtonLink
                href={service.hero?.primaryCta?.href ?? "/contact"}
                variant="orange"
              >
                {service.hero?.primaryCta?.label ?? "Book a free scoping chat"}
              </ButtonLink>
            </div>
          </div>
        </section>
      )}

      {/* Why us — the shared benefits band; renders only for services
          with benefits content (CRM implementation per Sean's copy brief). */}
      <BenefitsBand
        eyebrow="Why us?"
        heading={service.benefitsHeading}
        intro={service.benefitsIntro}
        benefits={service.benefits}
        action={{ label: "Get the full Zippily story", href: "/about-us" }}
      />

      {/* Pricing (M18) — the shared section; white per the mock (the tan
          pain-points section sits directly above). */}
      <PricingSection
        pricingTable={service.pricingTable}
        pricing={service.pricing}
      />

      {/* Process — Deep Blue with outlined step cards and orange numerals,
          per the designer's pass; orange on Deep Blue is the permitted
          pairing. */}
      {(service.processSteps?.length ?? 0) > 0 && (
        <section className="bg-deep-blue text-white">
          <div className="mx-auto max-w-[90rem] px-6 py-14 sm:py-24">
            <div className="flex items-center gap-6">
              <h2 className="text-h2 sm:shrink-0">
                What&apos;s included, step by step
              </h2>
              <div aria-hidden className="h-px flex-1 bg-white/20" />
            </div>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {service.processSteps?.map((step, index) => (
                <div
                  key={step._key}
                  className="rounded-2xl border border-white/25 p-7"
                >
                  <p className="text-h3 font-semibold text-deep-orange">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-3 text-h4">{step.title}</h3>
                  <p className="mt-2 text-body text-white/75">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Testimonial — the case-study quote treatment; hidden when no
          testimonial exists (the designer's rule). Attribution Deep Blue,
          not the mock's orange (AA, not overridden here). */}
      {service.testimonial?.quote && (
        <section className="bg-white">
          <div className="mx-auto max-w-3xl px-6 py-14 sm:py-24 text-center">
            <QuoteMark className="mx-auto h-14 w-14" />
            <blockquote className="mt-8 text-body-lg leading-relaxed text-deep-blue md:text-h4 md:font-normal">
              &ldquo;{service.testimonial.quote}&rdquo;
            </blockquote>
            <p className="mt-8 text-caption font-semibold uppercase tracking-[0.1em] text-deep-blue">
              {[service.testimonial.name, service.testimonial.company]
                .filter(Boolean)
                .join(" — ")}
            </p>
          </div>
        </section>
      )}

      {/* Case study feature — the retainer page's social-proof card, shared
          into the template (Sean, Sep 2026: PH Digital as the proof on CRM
          implementation and post-sales excellence). Hidden unless the
          service references a case study; plays the film in the media pane
          when the story has one. */}
      {service.caseStudy && (
        <section className="bg-white">
          <div
            className={`mx-auto max-w-[90rem] px-6 ${
              // The testimonial above already carries the section rhythm;
              // without it this card follows a full-bleed section directly
              // and needs its own top padding.
              service.testimonial?.quote
                ? "pb-14 sm:pb-24"
                : "py-14 sm:py-24"
            }`}
          >
            <CaseFeature
              eyebrow="Proof in our promise"
              heading={
                service.proofHeading ??
                `How this played out for ${service.caseStudy.client}`
              }
              body={service.proofBody}
              // proofStat completes the proofHeading/proofBody trio this
              // card already renders — it was the only one of the three
              // never passed through, so editors filled it in and got an
              // empty stat rail. The card slices to two.
              stats={[
                ...(service.proofStat?.value
                  ? [
                      {
                        _key: "proofStat",
                        value: service.proofStat.value,
                        label: service.proofStat.label,
                      },
                    ]
                  : []),
                ...(service.caseStudy.stats ?? []),
              ]}
              href={
                service.caseStudy.status !== "comingSoon" &&
                service.caseStudy.slug?.current
                  ? `/our-work/${service.caseStudy.slug.current}`
                  : null
              }
              buttonLabel="View case study"
              image={service.caseStudy.photo}
              imageLabel={`${service.caseStudy.client} — project photo`}
              videoUrl={service.caseStudy.videoUrl}
              posterUrl={caseVideoPoster}
            />
          </div>
        </section>
      )}

      {/* Photo CTA — the route back out to the catalogue, over the shared
          photo from Site settings (plain Deep Blue until it lands). The
          designer's pass: "a way to link to the services main page again...
          more personalised and less AI vibes". */}
      <section className="relative overflow-hidden bg-deep-blue text-white">
        {settings?.serviceCtaImage && (
          <>
            <SanityImage
              image={settings.serviceCtaImage}
              width={1920}
              height={560}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div aria-hidden className="absolute inset-0 bg-deep-blue/70" />
          </>
        )}
        <div className="relative mx-auto max-w-[90rem] px-6 py-20 sm:py-28">
          <h2 className="max-w-xl text-h2">
            One of ten ways we get teams more from HubSpot.
          </h2>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/services" variant="orange">
              View more services
            </ButtonLink>
            <ButtonLink href="/contact" variant="ghost-light">
              Work with us
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Related services — picked in Studio and already dereferenced by
          SERVICE_QUERY, but nothing rendered them until Oct 2026. Light
          cards on white so this doesn't fight the stone section below. */}
      {(service.relatedServices?.length ?? 0) > 0 && (
        <section className="bg-white">
          <div className="mx-auto max-w-[90rem] px-6 py-14 sm:py-24">
            <h2 className="text-center text-h2">Often paired with</h2>
            <div className="mx-auto mt-12 grid max-w-5xl gap-6 md:grid-cols-3">
              {service.relatedServices?.map((related) => (
                <Link
                  key={related._id}
                  href={`/services/${related.slug?.current}`}
                  className="rounded-xl border border-[#DCDACB] bg-white p-7 transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  {related.icon && (
                    <Icon
                      name={related.icon}
                      className="h-6 w-6 text-deep-blue"
                    />
                  )}
                  <h3 className="mt-4 text-h4">{related.title}</h3>
                  {related.shortDescription && (
                    <p className="mt-3 text-body text-deep-blue-80">
                      {related.shortDescription}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Helpful resources — related posts picked in Studio; hidden when
          none are set. Cards match the homepage blog teaser. */}
      {(service.relatedPosts?.length ?? 0) > 0 && (
        // Flat stone colour + the extracted corner leaves instead of the
        // full texture — bg-cover was cropping the saplings to slivers.
        <section className="relative overflow-hidden bg-[#F8F8F2]">
          <LeafCorners />
          <div className="relative mx-auto max-w-[90rem] px-6 py-14 sm:py-24">
            <h2 className="text-center text-h2">Helpful resources</h2>
            <div className="mx-auto mt-12 grid max-w-5xl gap-6 md:grid-cols-2">
              {service.relatedPosts?.map((post) => (
                <Link
                  key={post._id}
                  href={`/insights/${post.slug?.current}`}
                  className="overflow-hidden rounded-xl bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  {/* No cover, no image band — a grey box told the reader
                      nothing the headline underneath does not. */}
                  {post.coverImage?.asset && (
                    <SanityImage
                      image={post.coverImage}
                      width={560}
                      height={245}
                      fit="max"
                      // Whole cover, as on the Insight Hub grid cards: a crop
                      // sliced the headline off title-card covers.
                      className="h-52 w-full bg-white object-contain"
                    />
                  )}
                  <div className="p-7">
                    <p className="text-caption text-deep-blue-80">
                      {formatDate(post.publishedAt)} · {post.readTime} min read
                    </p>
                    <h3 className="mt-2 text-h4">{post.title}</h3>
                    {post.excerpt && (
                      <p className="mt-3 text-body text-deep-blue-80">
                        {post.excerpt}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ (M26) */}
      <FaqJsonLd faqs={service.faqs} />
      <FaqAccordion
        heading="Before you book — the honest answers"
        faqs={service.faqs}
        name={`service-faq-${slug}`}
      />

      <CtaBanner data={service.ctaBanner} />
    </>
  );
}
