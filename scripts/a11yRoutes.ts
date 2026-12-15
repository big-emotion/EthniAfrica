import type { Language } from "@/types/shared";
import {
  getCountryRoute,
  getFamilyRoute,
  getLocalizedRoute,
  getPeopleLinksRoute,
  getPeopleRoute,
  getStaticPageRoute,
} from "@/lib/routing";

/**
 * The live Next.js routes the axe gate audits, in one importable module.
 *
 * It sits beside `a11y-test.ts` rather than inside it because that file calls
 * `runA11yTests()` at load and exits the process — importing it from a test
 * would run the whole audit. `qualityGateRoutes.test.ts` used to work around
 * that by reading the file as text and grepping it for route strings, which
 * only holds while the routes are spelled out. They are composed now, so the
 * list moves here and both readers get the same array.
 *
 * Composed from the slug table, never spelled out: a gate that audits an
 * address the site stopped serving reports a clean run against a 404, and Lot
 * 3 moved every module route named below.
 *
 * The three fiche routes are one representative assembled fiche per AFRIK
 * entity type (FR102). All three are needed because the panel-kind ×
 * entity-type matrix (panelRegistry.tsx) gives each type a different chapter
 * sequence, so a panel regression can miss two of them entirely. Canonical
 * AFRIK identifiers only — never display-name slugs.
 *
 * The five routes above them are one representative route per charter
 * route-family rolled out in 16.4–16.9 (ETNI-807 · FR110). The sign-in page
 * stands in for the moderation surface: the admin console itself redirects
 * unauthenticated visitors on mount, so auditing it unauthenticated would
 * measure the redirect, not the admin/moderation charter chrome. The
 * segment after `admin` has no slug-table entry, so it is written out.
 *
 * The links page (Epic 11, Story 11.11 · AR20) mounts the EgoNetworkGraph
 * lazily (next/dynamic ssr:false); this gate keeps the graph's keyboard/ARIA
 * contract at zero serious/critical.
 *
 * The doctrine routes (ETNI-1622) are this gate's only coverage of an MDX
 * render through next-mdx-remote/rsc: every detail page 500'd on a built
 * server while its unit test (which mocks next-mdx-remote entirely) stayed
 * green, and this axe run is the one CI job that both builds+starts a real
 * server and fails on a >= 400 status before trusting the audit. The index
 * and one representative slug are both listed, since the index alone had
 * stayed healthy the whole time the slug route was down.
 */
const liveRoutesFor = (locale: Language): string[] => [
  `/${locale}`,
  getLocalizedRoute(locale, "peoples"),
  getLocalizedRoute(locale, "search"),
  // The bare search route above audits the empty state only. These two cover
  // the result feed's other two states this gate had never reached: an exact
  // match against real corpus data (`Mandé`, FLG_MANDE) and a name the corpus
  // holds nothing for, which draws the unknown-name confession rather than an
  // empty results list (ETNI-1966, search-result-feed-completion.md §5.3).
  `${getLocalizedRoute(locale, "search")}?q=mand%C3%A9`,
  `${getLocalizedRoute(locale, "search")}?q=kossiwa`,
  getStaticPageRoute(locale, "legalNotice"),
  `${getStaticPageRoute(locale, "admin")}/connexion`,
  getFamilyRoute(locale, "FLG_BANTU"),
  getPeopleRoute(locale, "PPL_WOLOF"),
  getCountryRoute(locale, "SEN"),
  getPeopleLinksRoute(locale, "PPL_WOLOF"),
  getLocalizedRoute(locale, "doctrine"),
  `${getLocalizedRoute(locale, "doctrine")}/classifications-contestees`,
];

// @req REQ-141
export const LIVE_ROUTES = liveRoutesFor("fr");
