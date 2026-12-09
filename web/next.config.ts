import type { NextConfig } from "next";
import { CONTENT_SIGNAL } from "./lib/robotsTxt.ts";

// 301s from the old Squarespace URLs (tracker "Existing URL" column).
// Inert until the domain points at this Worker; preserves rankings at cutover.
const LEGACY_REDIRECTS: { source: string; destination: string }[] = [
  { source: "/home", destination: "/" },
  { source: "/our-solutions", destination: "/services" },
  { source: "/hubspot-crm-implementation", destination: "/services/crm-implementation" },
  { source: "/crm-audit", destination: "/services/hubspot-audit" },
  { source: "/hubspot-training", destination: "/services/hubspot-training" },
  { source: "/marketing-automation", destination: "/services/marketing-automation" },
  { source: "/hubspot-ai-automation-advisory", destination: "/services/ai-solutions" },
  { source: "/revops-retainer", destination: "/services/revops-retainers" },
  { source: "/customer-journey-workshop", destination: "/services/customer-journey-mapping" },
  // The next three are indexed but were never in the Squarespace sitemap, so
  // the original mapping could not see them. Found by comparing Search Console's
  // page list against the sitemap - a reminder that the sitemap is what a site
  // claims, not what Google actually holds.
  { source: "/buyer-journey-workshop", destination: "/services/customer-journey-mapping" },
  { source: "/hubspot-health-check", destination: "/services/hubspot-audit" },
  { source: "/hubspot-integrations", destination: "/services/websites-and-integrations" },
  // Goes to the post rather than the service page: the post covers Xero
  // specifically and is live, where the service page is still a placeholder.
  { source: "/hubspot-integrations/xero", destination: "/insights/hubspot-xero-integration" },
  { source: "/faqs", destination: "/" },
  // The interim build ran the hub at /solutions before it was renamed
  // back to /platforms (Sean, 19 Aug 2026) — the Squarespace original.
  { source: "/solutions", destination: "/platforms" },
  { source: "/solutions/:slug", destination: "/platforms/:slug" },
  // Retired platform pages, pointed at the platforms hub.
  //
  // They were briefly aimed at comparison posts commissioned to inherit their
  // ranking. Search Console settled it: 765 impressions and one click across
  // all three in a quarter, and the queries behind them (attio crm, folk app,
  // what is attio) are people looking for those tools, not for a HubSpot
  // partner. Almost nothing is lost here, and it removes the last thing
  // blocking the cutover.
  //
  // The posts remain worth writing — Google already ranks the old pages 7-17
  // for those terms — but as a growth project, not a launch gate.
  { source: "/platforms/attio", destination: "/platforms" },
  { source: "/platforms/folk", destination: "/platforms" },
  { source: "/platforms/pandadoc", destination: "/platforms" },
  { source: "/crm-for-finance", destination: "/industries/financial-services" },
  { source: "/crm-for-non-profits", destination: "/industries/non-profits" },
  { source: "/crm-for-startups-and-saas", destination: "/industries/saas" },
  { source: "/crm-for-property", destination: "/industries/property-development" },
  { source: "/case-studies", destination: "/our-work" },
  { source: "/testimonials", destination: "/our-work" },
  { source: "/case-studies/:slug", destination: "/our-work/:slug" },
  { source: "/blog", destination: "/insights" },
  // The Squarespace post whose slug was an auto-generated id. Renamed for
  // readability, so its old URL needs its own hop — the generic rule below
  // would send it to a slug that no longer exists.
  {
    source: "/blog/5yh0a2hi82nkj6y0w8sonvdqgqtl0e",
    destination: "/insights/mapping-your-tech-ecosystem",
  },
  // Never migrated, so the generic rule below would send each to a slug that
  // does not exist. These three parked at the hub until Sean picked the
  // closest surviving post for each (11 Oct 2026) — a specific post is a far
  // better landing than the hub for someone arriving on a named article.
  {
    source: "/blog/common-mistakes-when-onboarding-hubspot-and-how-to-prevent-them",
    destination: "/insights/ownership-gaps-create-operational-chaos",
  },
  {
    // The 2026 rewrite of this post, published 11 Oct.
    source: "/blog/top-hubspot-ai-features-to-accelerate-your-business-in-2025",
    destination: "/insights/hubspot-ai-features",
  },
  {
    source: "/blog/why-your-business-needs-marketing-automation-in-2025-before-you-fall-behind",
    destination:
      "/insights/designing-a-high-performing-email-automation-strategy-a-step-by-step-guide-for-growing-businesses",
  },
  {
    source: "/insights/best-crm-for-small-business-in-nz-2026",
    destination: "/insights/best-crms-for-small-business-2026",
  },
  // The Squarespace original of the post merged above. Without this explicit
  // rule the generic /blog/:slug below sends it to the merged slug, which
  // then redirects again — a two-hop chain for a URL that has one correct
  // destination.
  {
    source: "/blog/best-crm-for-small-business-in-nz-2026",
    destination: "/insights/best-crms-for-small-business-2026",
  },
  // The 2025 edition, superseded by the 2026 post. Indexed but absent from the
  // sitemap, so the generic rule below was sending it to a slug that does not
  // exist. Points at the current edition rather than the hub.
  {
    source: "/blog/best-crms-for-small-business-2025",
    destination: "/insights/best-crms-for-small-business-2026",
  },
  // Retired as dated or superseded. Both earned nothing in the last quarter -
  // 3 and 0 impressions - so the hub is a fair landing rather than a loss.
  // Explicit rules, because the generic one below would send each to a slug
  // that no longer exists.
  { source: "/blog/top-hubspot-features-from-inbound-2025", destination: "/insights" },
  { source: "/blog/hubspot-updates-whats-new", destination: "/insights" },
  // Squarespace tag archives are two segments, so the post rule cannot match.
  { source: "/blog/tag/:tag*", destination: "/insights" },
  { source: "/blog/:slug", destination: "/insights/:slug" },
  // Events live at /events but sit under About us in the nav.
  { source: "/about-us/events", destination: "/events" },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.sanity.io" },
      // Vimeo poster frames, recovered via oEmbed (lib/vimeoPoster.ts).
      { protocol: "https", hostname: "i.vimeocdn.com" },
    ],
  },
  async redirects() {
    return [
      ...LEGACY_REDIRECTS.map((redirect) => ({
        ...redirect,
        permanent: true,
      })),
      // Browsers and some crawlers ask for /favicon.ico whatever the page
      // says; the icon is app/icon.png, linked from every page. Temporary,
      // so nothing caches the answer if the icon file is ever renamed.
      { source: "/favicon.ico", destination: "/icon.png", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        // The same preference robots.txt states, on every response. It matters
        // most if Cloudflare's "Markdown for Agents" is ever switched on:
        // Cloudflare adds `ai-train=yes` to converted pages unless the origin
        // sends its own signal, which would contradict robots.txt.
        source: "/:path*",
        headers: [{ key: "Content-Signal", value: CONTENT_SIGNAL }],
      },
      {
        // Points agents at the site's machine-readable description (RFC 8288).
        // llms.txt is the only such resource we publish, so it is the only
        // thing named: no api-catalog, because there is no public API.
        source: "/",
        headers: [
          { key: "Link", value: '</llms.txt>; rel="describedby"; type="text/plain"' },
        ],
      },
    ];
  },
};

export default nextConfig;
