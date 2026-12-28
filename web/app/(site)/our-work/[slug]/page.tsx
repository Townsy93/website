import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { pageMeta } from "@/lib/ogImage";
import { findRedirect } from "@/lib/redirects";
import { client } from "@/sanity/client";
import { sanityFetch } from "@/sanity/fetch";
import {
  CASE_STUDY_QUERY,
  CASE_STUDY_SLUGS_QUERY,
  RELATED_CASE_STUDIES_QUERY,
  SITE_SETTINGS_QUERY,
} from "@/sanity/queries";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { CertificationBadges } from "@/components/ui/CertificationBadges";
import { isSquareish } from "@/lib/imageShape";
import { CountUp } from "@/components/ui/CountUp";
import { QuoteMark } from "@/components/ui/QuoteMark";
import { SanityImage } from "@/components/ui/SanityImage";
import { CaseStudyCards } from "@/components/modules/CaseStudyCards";
import { FaqAccordion } from "@/components/modules/FaqAccordion";
import { LinkedText } from "@/components/ui/LinkedText";
import { PortableBody } from "@/components/modules/PortableBody";
import { StatsBand } from "@/components/modules/StatsBand";
import { VimeoEmbed } from "@/components/modules/VimeoEmbed";
import { FaqJsonLd, JsonLd, breadcrumbJsonLd } from "@/components/seo/JsonLd";
import { SITE_URL } from "@/lib/site";
import { caseStudyArticleJsonLd } from "@/lib/caseStudySchema";
import { urlFor } from "@/sanity/image";
import { resolveVideoPoster } from "@/lib/vimeoPoster";

export const revalidate = 3600;

export async function generateStaticParams() {
  const slugs = await client.fetch(CASE_STUDY_SLUGS_QUERY);
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const caseStudy = await sanityFetch(CASE_STUDY_QUERY, { slug });
  return {
    title: caseStudy?.seo?.metaTitle ?? caseStudy?.client ?? "Case study",
    description:
      caseStudy?.seo?.metaDescription ?? caseStudy?.resultLine ?? undefined,
    ...pageMeta(`/our-work/${slug}`, caseStudy?.seo),
    // follow stays true: these pages are redirect targets for the old
    // Squarespace case study URLs, and a nofollow would strand the equity
    // arriving from them rather than passing it on.
    ...(caseStudy?.seo?.noIndex || !caseStudy?.pageBuilt
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

/** Plain-text paragraphs: blank line = new paragraph. */
function paragraphs(text?: string | null): string[] {
  return (text ?? "")
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

// T9 v2 — the designer's case study layout (Aug 2026): centred hero with
// client logo, global stats band, about/challenge/solution, gallery
// straddling into a Deep Blue results section that repeats the case's own
// stats as callouts, the film, a full-bleed photo, and the big quote.
// Headings the design set orange-on-white are Deep Blue (Sean's AA ruling).
export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [caseStudy, settings, related] = await Promise.all([
    sanityFetch(CASE_STUDY_QUERY, { slug }),
    sanityFetch(SITE_SETTINGS_QUERY),
    sanityFetch(RELATED_CASE_STUDIES_QUERY, { slug }),
  ]);
  if (!caseStudy || caseStudy.status === "comingSoon") {
    // A retired slug redirects rather than 404ing — the old URL keeps its
    // inbound links, and losing them is the usual cost of a rename.
    const moved = await findRedirect(`/our-work/${slug}`);
    // 308 for a permanent move, so ranking passes to the new URL. A 307
    // tells search engines the move is temporary and passes nothing, which
    // would defeat the point of recording the redirect at all.
    if (moved) {
      if (moved.permanent) permanentRedirect(moved.to);
      redirect(moved.to);
    }
    notFound();
  }

  const trustStats = [
    { value: settings?.googleReviewCount, label: "5-star Google reviews" },
    {
      value: settings?.hubspotReviewCount,
      label: "5-star HubSpot Directory reviews",
    },
    { value: settings?.completedProjects, label: "Completed HubSpot projects" },
  ];

  const hasGallery = (caseStudy.gallery?.length ?? 0) > 0;
  const squareLogo = isSquareish(caseStudy.clientLogo?.asset?._ref);
  const videoPoster = await resolveVideoPoster(
    caseStudy.videoStill,
    caseStudy.videoUrl,
  );

  const aboutParagraphs = paragraphs(caseStudy.aboutBody);
  const hasStorySections =
    aboutParagraphs.length > 0 ||
    (caseStudy.challengeItems?.length ?? 0) > 0 ||
    (caseStudy.solutionItems?.length ?? 0) > 0;

  // The hero photo, cropped to the 1.91:1 shape Google wants for article
  // images; the logo is not a picture of the work, so it is not a fallback.
  const articleImage = caseStudy.photo?.asset
    ? urlFor(caseStudy.photo).width(1200).height(630).fit("crop").url()
    : null;

  return (
    <>
      <JsonLd
        data={caseStudyArticleJsonLd({
          siteUrl: SITE_URL,
          slug,
          client: caseStudy.client,
          headline: caseStudy.headline,
          description: caseStudy.seo?.metaDescription ?? caseStudy.resultLine,
          imageUrl: articleImage,
          createdAt: caseStudy._createdAt,
          updatedAt: caseStudy._updatedAt,
          clientUrl: caseStudy.clientUrl,
        })}
      />
      <FaqJsonLd faqs={caseStudy.faqs} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", url: SITE_URL },
          { name: "Our work", url: `${SITE_URL}/our-work` },
          {
            name: caseStudy.client ?? slug,
            url: `${SITE_URL}/our-work/${slug}`,
          },
        ])}
      />
      {/* Hero — centred, client logo above the pills. */}
      <section className="bg-deep-blue text-white">
        <div className="mx-auto max-w-[90rem] px-6 pb-12 pt-20 sm:pb-20 sm:pt-28">
          <nav aria-label="Breadcrumb" className="text-caption text-white/50">
            <Link href="/our-work" className="text-sky-blue hover:underline">
              Our work
            </Link>{" "}
            › <span className="text-white/80">{caseStudy.client}</span>
          </nav>
          {/* max-w-4xl (not 3xl) — the designer's H1 standard: a wider box
              so headlines break later and text-pretty can kill orphans. */}
          <div className="mx-auto max-w-4xl pt-6 text-center">
            {caseStudy.clientLogo ? (
              // fit="max" because the default crops to the box's aspect
              // ratio, and this box is a 200x56 strip. A square logo lost its
              // roof mark and "HOMES" and kept a band of the wordmark;
              // wider ones lost a quarter of their height. Every case study
              // logo on the site was being cut this way.
              squareLogo ? (
                // A square logo cannot live in a 36px-tall strip — its
                // smallest text would be a few pixels high — so it is shown
                // as a tile at a readable size. The white ground is for a
                // transparent square logo; an opaque one covers it entirely,
                // which is why the rounded corners come from overflow-hidden.
                <span className="inline-flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl bg-white">
                  <SanityImage
                    image={caseStudy.clientLogo}
                    width={96}
                    height={96}
                    fit="max"
                    className="h-24 w-24 object-contain"
                  />
                </span>
              ) : (
                <span className="inline-flex h-16 items-center rounded-xl bg-white px-7">
                  <SanityImage
                    image={caseStudy.clientLogo}
                    width={200}
                    height={56}
                    fit="max"
                    className="h-9 w-auto object-contain"
                  />
                </span>
              )
            ) : (
              <p className="text-h4">{caseStudy.client}</p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {caseStudy.service?.title && (
                <Link
                  href={`/services/${caseStudy.service.slug?.current}`}
                  className="rounded-full bg-sky-blue/15 px-4 py-1.5 text-caption font-semibold text-sky-blue"
                >
                  {caseStudy.service.title}
                </Link>
              )}
              {caseStudy.industry?.title &&
                (caseStudy.industry.pageBuilt &&
                caseStudy.industry.slug?.current ? (
                  // Linked only when the industry page is live: an unbuilt
                  // one is noindexed, and a link to it is a dead end.
                  <Link
                    href={`/industries/${caseStudy.industry.slug.current}`}
                    className="rounded-full border border-white/20 px-4 py-1.5 text-caption font-semibold text-white/80 transition hover:border-white/60 hover:text-white"
                  >
                    {caseStudy.industry.title}
                  </Link>
                ) : (
                  <span className="rounded-full border border-white/20 px-4 py-1.5 text-caption font-semibold text-white/80">
                    {caseStudy.industry.title}
                  </span>
                ))}
            </div>
            <h1 className="mt-7 text-pretty text-h1-mobile md:text-h1">
              {caseStudy.headline ?? caseStudy.client}
            </h1>
            {caseStudy.resultLine && (
              <p className="mx-auto mt-6 max-w-2xl text-body-lg text-white/70">
                {caseStudy.resultLine}
              </p>
            )}
            {/* The industry's certifications, not a field of its own: a badge
                earned for property and construction work shows here for every
                case study in that industry from the one edit on the industry. */}
            <CertificationBadges
              certifications={caseStudy.industry?.certifications}
              className="mt-8 items-center"
            />
          </div>
        </div>
      </section>

      {/* Trust stats — the shared band. */}
      <StatsBand stats={trustStats} background="bg-off-white-tan/50" />

      {/* The short version — the first text on the page, the part an AI
          answer quotes — with the snapshot panel beside it. Either can stand
          alone; with neither the section is not rendered. */}
      {(caseStudy.shortVersion || (caseStudy.snapshot?.length ?? 0) > 0) && (
        <section className="bg-white">
          <div
            className={`mx-auto max-w-[90rem] gap-12 px-6 py-14 sm:py-20 ${
              caseStudy.shortVersion && (caseStudy.snapshot?.length ?? 0) > 0
                ? "grid lg:grid-cols-[1.2fr_0.8fr]"
                : "max-w-3xl"
            }`}
          >
            {caseStudy.shortVersion && (
              <div>
                <h2 className="text-h2 text-deep-blue">The short version</h2>
                <p className="mt-6 max-w-2xl text-body-lg text-deep-blue-80">
                  <LinkedText text={caseStudy.shortVersion} />
                </p>
              </div>
            )}
            {(caseStudy.snapshot?.length ?? 0) > 0 && (
              <dl className="rounded-2xl border border-deep-blue/15 bg-off-white-tan/40 px-6 py-2">
                {caseStudy.snapshot?.map((row) => (
                  <div
                    key={row._key}
                    className="border-b border-deep-blue/10 py-4 last:border-b-0"
                  >
                    <dt className="text-caption font-semibold uppercase tracking-[0.1em] text-deep-blue-80">
                      {row.label}
                    </dt>
                    <dd className="mt-1 text-body text-deep-blue">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>
      )}

      {hasStorySections ? (
        <>
          {/* About the client — image beside plain paragraphs. */}
          <section className="bg-white">
            <div className="mx-auto grid max-w-[90rem] items-center gap-12 px-6 py-14 sm:py-24 lg:grid-cols-[0.9fr_1.1fr]">
              <SanityImage
                image={caseStudy.aboutImage ?? caseStudy.photo}
                width={520}
                height={440}
                className="h-72 w-full rounded-2xl object-cover lg:h-100"
                placeholderLabel={`${caseStudy.client} — from their website`}
              />
              <div>
                <h2 className="text-h2 text-deep-blue">
                  About {caseStudy.client}
                </h2>
                <div className="mt-6 flex max-w-xl flex-col gap-4 text-body text-deep-blue-80">
                  {aboutParagraphs.map((part) => (
                    <p key={part.slice(0, 40)}>
                      <LinkedText text={part} />
                    </p>
                  ))}
                </div>
                {caseStudy.clientUrl && (
                  <a
                    href={caseStudy.clientUrl}
                    target="_blank"
                    rel="noopener"
                    className="mt-5 inline-block text-body font-semibold text-deep-blue underline underline-offset-2 hover:no-underline"
                  >
                    Visit {caseStudy.client}&rsquo;s website
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </div>
            </div>
          </section>

          {/* Challenge / Solution — two columns above a hairline. */}
          {((caseStudy.challengeItems?.length ?? 0) > 0 ||
            (caseStudy.solutionItems?.length ?? 0) > 0) && (
            <section className="bg-white">
              <div className="mx-auto max-w-[90rem] px-6 pb-14 sm:pb-24">
                <div aria-hidden className="h-px w-full bg-deep-blue/15" />
                <div className="mt-14 grid gap-14 lg:grid-cols-2">
                  {[
                    { title: "The challenge", items: caseStudy.challengeItems },
                    { title: "The solution", items: caseStudy.solutionItems },
                  ].map(
                    (column) =>
                      (column.items?.length ?? 0) > 0 && (
                        <div key={column.title}>
                          <h2 className="text-h2 text-deep-blue">
                            {column.title}
                          </h2>
                          <div className="mt-7 flex flex-col gap-7">
                            {column.items?.map((item, itemIndex) => (
                              <div key={item._key}>
                                {/* Orange caps per Sean's explicit direction,
                                    matching the design. */}
                                {item.heading && (
                                  <h3 className="text-caption font-semibold uppercase tracking-[0.1em] text-deep-orange">
                                    {column.title === "The solution" &&
                                      caseStudy.numberSolutionSteps &&
                                      `${itemIndex + 1}. `}
                                    {item.heading}
                                  </h3>
                                )}
                                <div className="mt-2 flex max-w-xl flex-col gap-3 text-body text-deep-blue-80">
                                  {paragraphs(item.text).map((part) => (
                                    <p key={part.slice(0, 40)}>
                                      <LinkedText text={part} />
                                    </p>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ),
                  )}
                </div>
              </div>
            </section>
          )}

          {/* More detail — the before/after table, tools used. Its own field,
              so a case study's old intro in "Story" never surfaces here. */}
          {(caseStudy.detailBody?.length ?? 0) > 0 && (
            <section className="bg-white">
              <div className="mx-auto max-w-3xl px-6 pb-14 sm:pb-24">
                <PortableBody value={caseStudy.detailBody} />
              </div>
            </section>
          )}
        </>
      ) : (
        /* Legacy layout for case studies written before the v2 fields. */
        <section className="bg-white">
          <div className="mx-auto max-w-3xl px-6 py-10 sm:py-16">
            {caseStudy.body ? (
              <PortableBody value={caseStudy.body} />
            ) : (
              <p className="text-body-lg text-deep-blue-80">
                The full {caseStudy.client} story is being written up — in the
                meantime, the numbers above tell most of it.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Gallery straddling into the results section — the stills sit half
          on white, half on the Deep Blue below. It used to pad itself out to
          three grey boxes when the case study had no stills; now it simply
          isn't there, and the results section below drops the top padding it
          only needed to clear the overlap. */}
      {hasGallery && (
        <section className="bg-white">
          <div className="relative z-10 mx-auto -mb-28 grid max-w-[90rem] grid-cols-1 gap-6 px-6 sm:grid-cols-3">
            {caseStudy.gallery?.map((image, index) => (
              <SanityImage
                key={index}
                image={image}
                width={440}
                height={300}
                className="h-48 w-full rounded-2xl object-cover shadow-lg sm:h-56"
              />
            ))}
          </div>
        </section>
      )}

      {/* The results — Deep Blue; the case's own stats repeat as callout
          rows, per the designer's "repeat stats again for impact". */}
      <section className="bg-deep-blue text-white">
        <div
          className={`mx-auto grid max-w-[90rem] items-center gap-12 px-6 pb-14 sm:pb-24 lg:grid-cols-2 ${
            hasGallery ? "pt-44" : "pt-14 sm:pt-24"
          }`}
        >
          <div>
            <h2 className="text-h2">The results</h2>
            {caseStudy.resultsText && (
              <p className="mt-5 max-w-xl text-body-lg text-white/75">
                <LinkedText text={caseStudy.resultsText} tone="dark" />
              </p>
            )}
            {(caseStudy.resultsBullets?.length ?? 0) > 0 && (
              <>
                <p className="mt-6 text-body text-white/75">
                  Working together brought:
                </p>
                <ul className="mt-3 flex max-w-xl list-disc flex-col gap-2 pl-5 text-body text-white/75">
                  {caseStudy.resultsBullets?.map((bullet) => (
                    <li key={bullet.slice(0, 40)}>{bullet}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
          {(caseStudy.stats?.length ?? 0) > 0 && (
            <div className="flex flex-col gap-5">
              {caseStudy.stats?.map((stat) => (
                <div
                  key={stat._key}
                  className="flex items-center gap-6 rounded-xl border border-white/25 px-7 py-5"
                >
                  {/* Orange on Deep Blue — the permitted pairing. */}
                  <p className="shrink-0 text-h2 font-semibold leading-none text-deep-orange">
                    <CountUp value={stat.value} />
                  </p>
                  <p className="text-body text-white/85">{stat.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* The film — click-to-play with sound. Not every client is filmed, so
          the whole section drops out when there is no video rather than
          holding space with a placeholder: a "coming soon" box on a story
          that will never have a film reads as something broken. */}
      {caseStudy.videoUrl && (
        <section
          className="bg-white bg-cover bg-center"
          style={{ backgroundImage: "url(/intro-background.png)" }}
        >
          <div className="mx-auto max-w-4xl px-6 py-14 sm:py-24 text-center">
            <h2 className="text-h2 text-deep-blue">
              Watch the full case study
            </h2>
            <div className="mt-10 text-left">
              <VimeoEmbed
                url={caseStudy.videoUrl}
                title={`${caseStudy.client} case study`}
                posterUrl={videoPoster}
              />
            </div>
          </div>
        </section>
      )}

      {/* Full-bleed photo — always present; labelled placeholder until the
          photo is uploaded. */}
      <SanityImage
        image={caseStudy.fullBleedPhoto ?? caseStudy.photo}
        width={1920}
        height={640}
        className="h-72 w-full object-cover md:h-120"
        placeholderLabel={`${caseStudy.client} — full-width photo to come`}
      />

      {/* The quote — the brand speech-bubble mark (decorative, not text, so
          the AA ruling doesn't apply); the attribution is Deep Blue. */}
      {(caseStudy.quotes?.length ?? 0) > 0 && caseStudy.testimonial ? (
        <section className="bg-white">
          <div className="mx-auto max-w-3xl px-6 py-14 sm:py-24 text-center">
            <QuoteMark className="mx-auto h-14 w-14" />
            <h2 className="mt-6 text-h2 text-deep-blue">In their words</h2>
            <div className="mt-8 flex flex-col gap-8">
              {caseStudy.quotes?.map((quote) => (
                <blockquote
                  key={quote.slice(0, 40)}
                  className="text-body-lg leading-relaxed text-deep-blue md:text-h4 md:font-normal"
                >
                  &ldquo;{quote}&rdquo;
                </blockquote>
              ))}
            </div>
            <p className="mt-8 text-caption font-semibold uppercase tracking-[0.1em] text-deep-blue">
              {[
                caseStudy.testimonial.name,
                caseStudy.testimonial.role,
                caseStudy.testimonial.company,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          </div>
        </section>
      ) : (
        caseStudy.testimonial?.quote && (
          <section className="bg-white">
            <div className="mx-auto max-w-3xl px-6 py-14 sm:py-24 text-center">
              <QuoteMark className="mx-auto h-14 w-14" />
              <blockquote className="mt-8 text-body-lg leading-relaxed text-deep-blue md:text-h4 md:font-normal">
                &ldquo;{caseStudy.testimonial.quote}&rdquo;
              </blockquote>
              <p className="mt-8 text-caption font-semibold uppercase tracking-[0.1em] text-deep-blue">
                {[caseStudy.testimonial.name, caseStudy.testimonial.company]
                  .filter(Boolean)
                  .join(" — ")}
              </p>
            </div>
          </section>
        )
      )}

      <FaqAccordion
        heading="Frequently asked questions"
        faqs={caseStudy.faqs}
        name="case-study-faq"
      />

      {/* More of our work — the designer's closing strip: three other
          stories so the page ends with somewhere to go next. */}
      {related.length > 0 && (
        <section className="bg-off-white-tan">
          <div className="mx-auto max-w-[90rem] px-6 py-14 sm:py-24">
            <h2 className="text-center text-h2 text-deep-blue">
              More of our work
            </h2>
            <div className="mt-10">
              <CaseStudyCards
                items={related.map((item) => ({
                  ...item,
                  tag: item.service?.title ?? null,
                }))}
              />
            </div>
          </div>
        </section>
      )}

      {/* CTA — solid orange button and a wider sub-line, per the design
          annotations ("no orphan"). The bottom hairline is the designer's
          full-width line above the footer, matching the homepage — CTA and
          footer are both Deep Blue and otherwise read as one block. */}
      <section className="border-b border-white/15 bg-deep-blue text-white">
        <div className="mx-auto max-w-3xl px-6 py-14 sm:py-24 text-center">
          <h2 className="text-h2">
            {caseStudy.closingCta?.heading ?? "Want a story like this one?"}
          </h2>
          <div className="mx-auto mt-6 h-0.5 w-14 bg-sky-blue" aria-hidden />
          <p className="mx-auto mt-6 max-w-2xl text-body-lg text-white/65">
            {caseStudy.closingCta?.text ? (
              <LinkedText text={caseStudy.closingCta.text} tone="dark" />
            ) : (
              "A free 30-minute chat about where your HubSpot is at — no pitch deck, no pressure."
            )}
          </p>
          <ButtonLink
            href={caseStudy.closingCta?.buttonUrl ?? "/contact"}
            variant="orange"
            className="mt-10"
          >
            {caseStudy.closingCta?.buttonLabel ?? "Book your free chat"}
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
