import type { PageType } from "@/lib/routing";

// REQ-114: the three access modes are the three intents a reader arrives
// with, not the three entity types they end up reading. Explorer is for
// someone who already knows what they are after, Comprendre for someone
// asking where a claim comes from, Jouer for someone who wants the corpus
// to answer back. The modules live behind the click.
//
// This restores the verb taxonomy the design charter (atlas-charter.md §3)
// has described all along; the entity-shaped peuples/pays/familles modes
// shipped by ETNI-1216 are folded into Explorer, which is where a reader
// looking for a fiche was always going to land.
//
// The filing rule is "what the reader arrives with, what they leave with":
// Explorer takes a name and returns a fiche, Comprendre takes a question
// and returns an explanation crossing several fiches, Jouer takes nothing
// and returns a result the machine produced.
//
// One consequence of that rule is worth stating:
//
//   · Doctrine and À propos are on no axis at all. An access mode is a way
//     into the *corpus*; those two pages describe the *project*, so filing
//     them behind a reading intention promised a fiche and delivered a
//     colophon. They are reached from the footer's "Le projet" rubric.
//
// ETNI-2205 removed the two other axes, Articles (`dossiers`) and Jouer
// (`jeux`), with the discoveries: the site keeps only the pages that answer
// « where does this name come from » (page value audit of 2026-12-01). The
// type stays a union of one so the header, the footer and the hub keep
// reading the axes from here rather than assuming there is only one.
export type AccessMode = "atlas";

// @req REQ-114
export const ACCESS_MODES: AccessMode[] = ["atlas"];

// @req REQ-114
export const ACCESS_MODE_LABELS = {
  atlas: "Parcourir",
} satisfies Record<AccessMode, string>;

// One categorical accent per mode, from the CVD-validated four (color.css
// §"Categorical accents").
// @req REQ-114
export const ACCENT_BY_ACCESS_MODE: Record<AccessMode, string> = {
  atlas: "afh-accent-ocre",
};

// The Supabase table whose row count decides whether a "data" module is
// live (REQ-106).
export type ModuleDataSource =
  | "afrik_peoples"
  | "afrik_countries"
  | "afrik_language_families"
  | "afrik_languages"
  | "afrik_patronymes"
  | "afrik_people_relations";

// Every module the registry declares is listed and linked. What a module
// waits on is its corpus, never a switch:
//
// - "data": live once its backing table (dataSource) holds >= 1 row.
// - "static": a page that exists whatever the corpus holds — search renders
//   from code, so probing a table for it would only
//   invent a way for a working route to disappear.
//
// "flagged" and "unavailable" are gone. The first hid a built route behind
// an environment variable, so the quiz existed and no reader could reach
// it; the second reserved a way to announce a module before its route
// existed, and nothing used it. A module that cannot be reached is not a
// module — it is unmerged work.
//
// Whether the module is worth reaching is a different question, and it is
// `EditorialReadiness` below that answers it.
export type ModuleAvailability = "data" | "static";

/**
 * Whether the corpus behind a module is worth a reader's trip
 * (atlas-charter.md §3). Orthogonal to `availability`, which only ever asks
 * whether the module *has* anything: a table can be full of rows nobody
 * should be invited to read, and `static` has no table to consult at all.
 *
 * - "ready": the module is offered.
 * - "draft": the module is listed, routed and reachable by URL, and the hub
 *   renders it as the inert **Bientôt** row — the same row an empty module
 *   gets, because the reader is being told the same thing.
 *
 * Declared rather than measured, and deliberately not an environment
 * variable: the answer is a property of the corpus, so it is identical on
 * every machine, and filling a module means flipping one word here rather
 * than setting a variable somewhere a reader cannot see.
 */
export type EditorialReadiness = "ready" | "draft";

export interface HubModuleDefinition {
  id: string;
  name: string;
  accessMode: AccessMode;
  page: PageType | null;
  availability: ModuleAvailability;
  /**
   * Optional here only so the HubModule fixtures scattered across the home
   * and hub suites keep compiling. Every registry entry must declare one —
   * moduleVisibilityCharter.test.ts fails on an entry that omits it, because
   * a module that inherits maturity by omission is exactly the module that
   * ships half-written.
   */
  editorialReadiness?: EditorialReadiness;
  dataSource?: ModuleDataSource;
  /**
   * The plural noun a sentence uses for this class, where `name` is the label
   * a menu entry wears. "Les peuples d'Afrique" heads a nav item; prose says
   * "des peuples".
   *
   * Declared by the six corpus classes — an atlas module with a `dataSource` —
   * and by nothing else, because only a thing the corpus *holds* belongs in a
   * sentence describing what the corpus holds. It exists because these six
   * nouns were written out by hand on every surface that describes the
   * product, and each copy fell behind the corpus at its own pace: the site's
   * own meta description still named four of them.
   */
  corpusNoun?: string;
  /**
   * Kept out of the header and the hub grid, and out of nothing else.
   *
   * The third question the registry answers about a module, after "can it be
   * reached" (`availability`) and "is it worth the trip" (`editorialReadiness`):
   * would a reader ever arrive *wanting to browse this*. Some corpus surfaces
   * are lookups — you reach them holding the term you came for — and a menu
   * row is the wrong organ for them, because a menu invites a walk.
   *
   * Measured before it was believed. Appellations occupied one of seven atlas
   * rows on every page of the site and took 0 visits out of 219 pageviews in
   * the 30 days to 6 September 2026, while its own reason for existing — turn a
   * name heard elsewhere into the people it designates — was never wired into
   * the search that would have asked it. A row nobody clicks costs the six
   * beside it, since a reader reads the whole set before choosing any of it.
   *
   * This withholds a menu row and nothing more: the route stays built, the
   * trail keeps its axis crumb, the site plan keeps its line, the crawler keeps
   * its link. That is the whole difference between this field and
   * `NEXT_PUBLIC_FEATURE_QUIZ`, which made a finished page answer notFound() on
   * one machine and serve on another.
   */
  unlisted?: boolean;
}

// @req REQ-114
export const MODULE_DEFINITIONS: HubModuleDefinition[] = [
  // Pays opens Explorer. Of the four entry points it is the one a reader
  // already holds a name for before the atlas has taught them anything, and
  // the fiche it opens lists the peoples underneath it — so it is an entry
  // into the peoples too. Peuples first asked a reader to name a people in
  // order to find one.
  {
    id: "pays",
    name: "Les pays d'Afrique",
    accessMode: "atlas",
    page: "countries",
    availability: "data",
    editorialReadiness: "ready",
    dataSource: "afrik_countries",
    corpusNoun: "Pays",
  },
  {
    id: "peuples",
    name: "Les peuples d'Afrique",
    accessMode: "atlas",
    page: "peoples",
    availability: "data",
    editorialReadiness: "ready",
    dataSource: "afrik_peoples",
    corpusNoun: "Peuples",
  },
  // Named after what it holds, like its four neighbours. "L'arbre des
  // familles" named the *rendering* — a tree — and left the reader to supply
  // the noun: familles de quoi. The corpus had the answer written down all
  // along, one line below in `corpusNoun`.
  {
    id: "familles",
    name: "Les familles linguistiques",
    accessMode: "atlas",
    page: "families",
    availability: "data",
    editorialReadiness: "ready",
    dataSource: "afrik_language_families",
    corpusNoun: "Familles linguistiques",
  },
  // Filed directly after familles: a language is the next rung down the
  // AFRIK hierarchy (famille → langue → peuple → pays), and a reader who
  // arrives holding a language's name reaches it the same way as one holding
  // a family's (ETNI-1801/ETNI-1795).
  {
    id: "langues",
    name: "Les langues d'Afrique",
    accessMode: "atlas",
    page: "languages",
    availability: "data",
    editorialReadiness: "ready",
    dataSource: "afrik_languages",
    corpusNoun: "Langues",
  },
  // The fifth nominal entry point: a patronyme is the naming *system* a person
  // is named under, distinct from the autonyms and exonyms a people carries
  // (the appellations). Filed on the same axis because both take a name
  // and return a fiche, which is the atlas's rule, but kept on a separate id so
  // neither shadows the other (ETNI-1801).
  //
  // The id stays `patronymes` and the reader-facing word is `nom`, which is
  // DEC-038's split rather than an inconsistency: the public label is the word
  // a francophone types, and the internal word is what keeps this entity apart
  // from the two other things the repository calls "nom" — the appellations
  // index and ARCH-018's person. This entry said "Patronymes" for the whole of
  // ETNI-1803, so the menu named the axis one way while the trail, the footer
  // and the URL named it another.
  //
  // « Les noms d'Afrique » rather than « Noms » since the header amendment of
  // 7 September 2026, for the reason the plural was settled first: the entry
  // stands in a row of « Les pays d'Afrique », « Les peuples d'Afrique »,
  // « Les langues d'Afrique », and a bare noun among them reads as a field on
  // a form rather than as the fifth index. The phrase is not written for the
  // menu — it is already the title of the page the entry opens (`facets.ts`).
  // The short forms survive where they are right: the trail, the footer
  // directory, the plan du site, and the singular above one fiche
  // (`patronymes.eyebrow`).
  {
    id: "patronymes",
    name: "Les noms d'Afrique",
    accessMode: "atlas",
    page: "patronymes",
    availability: "data",
    editorialReadiness: "ready",
    dataSource: "afrik_patronymes",
    corpusNoun: "Noms",
  },
  // Recherche closes the atlas: it is where a reader goes once naming the
  // entity has not been enough.
  {
    id: "recherche",
    name: "Recherche libre",
    accessMode: "atlas",
    page: "search",
    availability: "static",
    editorialReadiness: "ready",
  },
];

// @req REQ-114
export const getModulesForAccessMode = (
  mode: AccessMode
): HubModuleDefinition[] =>
  MODULE_DEFINITIONS.filter((def) => def.accessMode === mode);

/**
 * What a reader is offered for an access mode: every module of that mode
 * except the ones declared `unlisted`.
 *
 * Availability is still not filtered here, and that half of the old comment
 * stands: the header renders inside PageLayout, a client component some fifty
 * pages mount, so it cannot run the hub's Supabase probe — but the probe only
 * ever answers "is this module's corpus empty", never "does this module
 * exist". A reader following a header link to a module whose table is empty
 * lands on that module's own empty state, which is a smaller failure than a
 * link that was never shown.
 *
 * `unlisted` is a different question and the only one this filter asks: not
 * "is there anything behind the door" but "would a reader ever have come
 * looking for it in a menu". Read by the header *and* by the hub grid
 * (`getHubModules`), because the charter's rule that a page states one
 * availability rather than one per surface applies to being offered at all.
 */
// @req REQ-114 @req REQ-106
export const getNavModules = (mode: AccessMode): HubModuleDefinition[] =>
  getModulesForAccessMode(mode).filter((definition) => !definition.unlisted);

/**
 * The four CVD-validated categorical accents, in the order the menu walks
 * them. Terre is in: on a module card the accent tints one 28px tile, which
 * is the fiche-scope conflict the axis list avoids, not a repeat of it.
 */
// @req REQ-114
export const ACCENT_CYCLE = [
  "afh-accent-ocre",
  "afh-accent-teal",
  "afh-accent-terre",
  "afh-accent-perv",
] as const;

const ACCENT_INDEX_BY_MODULE_ID = new Map(
  MODULE_DEFINITIONS.map((def, index) => [def.id, index])
);

/**
 * A module's accent is its position in the registry, cycled through the
 * four. The walk is continuous across the whole registry rather than
 * restarting per axis — that is what the mockup does, and it is why
 * Explorer reads ocre · teal · terre · perv
 * (docs/design/mockups/parts/nav-core.js).
 *
 * Derived rather than declared: an accent field on every entry is one more
 * chance per entry to file a duplicate beside its neighbour. The cost is that
 * inserting, removing or reordering an entry repaints every module after it,
 * which is why the whole map is pinned in moduleRegistry.test.ts.
 */
// @req REQ-114
export function accentForModule(
  def: Pick<HubModuleDefinition, "id">
): (typeof ACCENT_CYCLE)[number] {
  const index = ACCENT_INDEX_BY_MODULE_ID.get(def.id) ?? 0;
  return ACCENT_CYCLE[index % ACCENT_CYCLE.length];
}
