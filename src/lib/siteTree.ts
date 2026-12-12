import { siteTreeCopy } from "@/lib/i18n/copy/siteTree";
import { getLocalizedRoute, getStaticPageRoute } from "@/lib/routing";
import type { Language } from "@/types/shared";

/**
 * The rubrics of the site, written out rather than derived.
 *
 * One tree, read by both `src/app/sitemap.ts` and `/fr/plan-du-site`. Two
 * hand-kept lists would have drifted the week after they shipped, and a plan
 * that disagrees with the sitemap is worse than no plan at all.
 *
 * It is written by hand on purpose. A tree derived from `src/app/**` would
 * enumerate route files — including the ones that must never be crawled — and
 * would say nothing about what a rubric is *for*. The 890 fiches are not here
 * either: the reader wants the ways in, and the sitemap carries the fiches.
 *
 * The order follows the AFRIK hierarchy — linguistic family → language →
 * people → country — not the order of the menu. The menu answers "what do I
 * want to do"; a site plan answers "how is this corpus put together".
 */

export interface SiteTreeLink {
  href: string;
  label: string;
  /** Why this entry exists, in the reader's terms. One line. */
  note?: string;
}

export interface SiteTreeSection {
  id: string;
  title: string;
  blurb: string;
  links: SiteTreeLink[];
}

/**
 * The site plan, which is also the sitemap's only source.
 *
 * Some routes exist and are deliberately absent from both, and are named here
 * so the omission reads as a decision rather than an oversight:
 *
 *   · `admin/**`, `compte/**` — behind authentication (the console, and the
 *     reader account of REQ-213).
 *   · `report-error` — the far end of a flow, meaningless when entered cold
 *     from a search result.
 *
 * `confidentialite` and `politique-confidentialite` were here too — two
 * hand-written pages restating `politique-de-donnees`, left unlisted while the
 * legal call to retire them was pending. That call was made: they are deleted,
 * the consent banner names the canonical page, and one privacy policy is now
 * the only one a reader can reach.
 */
// @req REQ-110
export function getSiteTree(language: Language): SiteTreeSection[] {
  const route = (page: Parameters<typeof getLocalizedRoute>[1]) =>
    getLocalizedRoute(language, page);
  const copy = siteTreeCopy[language];

  return [
    /**
     * The three access modes are destinations again. ETNI-1555 had deleted
     * their landing pages, so each axis was a rubric heading with no address
     * of its own; the hubs came back on 7 September 2026 on the spread of
     * brand charter §8.6, and each rubric below now opens on its own hub link.
     *
     * This feed is the sitemap's only source (`getSiteTreePaths`), so a page
     * absent from here is a page no crawler is told about. That is why the
     * three links are added here rather than in the sitemap: one list, one
     * decision about what the site publishes.
     */
    {
      id: "accueil",
      title: copy.home.title,
      blurb: copy.home.blurb,
      links: [
        {
          href: `/${language}`,
          label: copy.home.label,
          note: copy.home.note,
        },
      ],
    },
    {
      id: "corpus",
      title: copy.corpus.title,
      blurb: copy.corpus.blurb,
      links: [
        {
          href: route("atlasHub"),
          label: copy.corpus.hub[0],
          note: copy.corpus.hub[1],
        },
        {
          href: route("families"),
          label: copy.corpus.families[0],
          note: copy.corpus.families[1],
        },
        {
          href: route("languages"),
          label: copy.corpus.languages[0],
          note: copy.corpus.languages[1],
        },
        {
          href: route("peoples"),
          label: copy.corpus.peoples[0],
          note: copy.corpus.peoples[1],
        },
        {
          href: route("countries"),
          label: copy.corpus.countries[0],
          note: copy.corpus.countries[1],
        },
        {
          href: route("patronymes"),
          label: copy.corpus.names[0],
          note: copy.corpus.names[1],
        },
        {
          href: route("search"),
          label: copy.corpus.search[0],
          note: copy.corpus.search[1],
        },
      ],
    },
    {
      id: "participer",
      title: copy.contribute.title,
      blurb: copy.contribute.blurb,
      links: [
        {
          href: getStaticPageRoute(language, "contribute"),
          label: copy.contribute.contribution[0],
          note: copy.contribute.contribution[1],
        },
        {
          href: getStaticPageRoute(language, "reports"),
          label: copy.contribute.reports[0],
          note: copy.contribute.reports[1],
        },
        {
          href: getStaticPageRoute(language, "assistant"),
          label: copy.contribute.assistant[0],
          note: copy.contribute.assistant[1],
        },
      ],
    },
    {
      id: "le-site",
      title: copy.site.title,
      blurb: copy.site.blurb,
      links: [
        { href: `/${language}/about`, label: copy.site.about },
        { href: route("approach"), label: copy.site.approach },
        {
          href: route("doctrine"),
          label: copy.site.doctrine[0],
          note: copy.site.doctrine[1],
        },
        {
          href: route("glossary"),
          label: copy.site.glossary[0],
          note: copy.site.glossary[1],
        },
        {
          href: route("sources"),
          label: copy.site.sources[0],
          note: copy.site.sources[1],
        },
        {
          href: "/docs/api/v2",
          label: copy.site.api[0],
          note: copy.site.api[1],
        },
        {
          href: getStaticPageRoute(language, "contact"),
          label: copy.site.contact[0],
          note: copy.site.contact[1],
        },
        {
          href: getStaticPageRoute(language, "accessibility"),
          label: copy.site.accessibility,
        },
        {
          href: getStaticPageRoute(language, "legalNotice"),
          label: copy.site.legal,
        },
        {
          href: getStaticPageRoute(language, "dataPolicy"),
          label: copy.site.data,
        },
        {
          href: getStaticPageRoute(language, "sitemap"),
          label: copy.site.sitemap,
        },
      ],
    },
  ];
}

/**
 * Every in-site path the tree names, deduplicated.
 *
 * `/docs/api/v2` is filtered out: it is served outside the `[lang]` tree by
 * the OpenAPI viewer, and the sitemap addresses reading routes.
 */
// @req REQ-110
export function getSiteTreePaths(language: Language): string[] {
  const paths = getSiteTree(language)
    .flatMap((section) => section.links.map((link) => link.href))
    .filter((href) => href.startsWith(`/${language}`));
  return [...new Set(paths)];
}
