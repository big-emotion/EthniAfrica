import { getNameAnswerRoute } from "@/lib/routing";
import { isLocale } from "@/lib/locale";
import type { Language } from "@/types/shared";

// Kept as data: the spellings are corpus names, not interface copy.
import retiredStoryNames from "./retiredStoryNames.json";

/**
 * The side sections ETNI-2205 removed, and where their published addresses
 * lead now. Like `legacyEnglishPaths.ts`, this is a frozen redirect table: it
 * should never grow, and nothing renders from it.
 *
 * The site keeps only pages that answer « where does this name come from »
 * (page value audit of 2026-12-01). A story that explained a name sends its
 * reader to that name's result page, which carries the same history with its
 * sources; everything else lands on the home page, whose first act is a
 * search. A 404 would have been the honest alternative, but these addresses
 * were shared on the networks and indexed, and a 308 keeps them useful.
 */

// Matched on whole segments, so `/fr/jeux-video` would not be swept up.
const RETIRED_HEADS = [
  "decouvertes",
  "dossiers",
  "jeux",
  "comparer",
  "atlas/appellations",
  "fonds-decran",
] as const;

// The two sections whose single-segment pages were stories about one name.
const STORY_HEADS = new Set(["decouvertes", "dossiers"]);

/**
 * The name each story was about, in a spelling the result page answers
 * (checked against the production sitemap on 2026-12-03). A slug absent here
 * either explained no corpus name (« Carnaval », a reading list) or a place
 * the result page does not read yet, and goes to the home page.
 *
 * Discoveries and articles share most slugs, so one table serves both heads.
 * When « one page per subject » ships, these targets may move to the
 * subject's page (open question on ETNI-2205).
 */
const STORY_NAMES: Readonly<Record<string, string>> = retiredStoryNames;

/**
 * Where a retired section's address leads now, or null when the path is not
 * in one. The query is the caller's, as in the proxy's other tables.
 */
// @req REQ-091
export function resolveRetiredSectionPath(pathname: string): string | null {
  const match = pathname.match(/^\/([a-z]{2})\/(.+?)\/*$/);
  if (!match || !isLocale(match[1])) return null;

  const [, locale, rest] = match;
  const head = RETIRED_HEADS.find(
    (candidate) => rest === candidate || rest.startsWith(`${candidate}/`)
  );
  if (!head) return null;

  const tail = rest.slice(head.length + 1);
  return STORY_HEADS.has(head) ? retiredStoryRoute(locale, tail) : `/${locale}`;
}

/**
 * Where a retired story (a discovery or an article) is read now: the result
 * page of the name it explained, or the home page. The public search API
 * still lists the shorts, and links them here rather than through a 308.
 */
// @req REQ-091
export function retiredStoryRoute(language: Language, slug: string): string {
  // Own keys only: `/fr/dossiers/constructor` must not read the prototype.
  return Object.hasOwn(STORY_NAMES, slug)
    ? getNameAnswerRoute(language, STORY_NAMES[slug])
    : `/${language}`;
}
