/**
 * The shapes the « Qui a donné ce nom ? » dossier is written in.
 *
 * The dossier's whole argument is "here is how many, and here is who says
 * so". That makes two things load-bearing that prose alone cannot carry, and
 * both are types here rather than conventions:
 *
 *   - a figure declares **where it comes from** (`CorpusFigure`), because the
 *     dossier mixes numbers read from the database at render, numbers counted
 *     off the git corpus, numbers a human read out of free prose, and numbers
 *     the corpus cannot produce at all. Printing all four the same way is the
 *     defect this dossier exists to describe;
 *   - a paragraph declares **what backs it** (`ProseBlock`), because a test
 *     can then refuse to publish a dated or numbered claim that cites nothing.
 *
 * Sources are entries in one bibliography addressed by key, not objects
 * inlined at each use. `didYouKnowFacts.ts` inlines them, which is right for
 * 28 independent cards; across five chapters and thirty glossary notices the
 * same work would be retyped six times and drift. The corpus already settled
 * this the other way — a patronyme fiche carries `sources[{ sourceKey, … }]`
 * and refers to them by `sourceRefs` — so this follows the corpus.
 */

import type { SourceTier, StructuredSourceKind } from "@/types/sources";

/** A key into `NOMMER_BIBLIOGRAPHY`, e.g. `"bleek-1862"`. */
export type SourceKey = string;

/** A key into `NOMMER_FIGURES`, e.g. `"corpus-exonyms"`. */
export type FigureKey = string;

/**
 * One work the dossier cites.
 *
 * The authority field is named `standing`, not `tier`, and typed to include
 * `needs_review`. That is exactly the signature of `sourceStandingLabel`,
 * which is the only thing allowed to turn it into words: `strictNullChecks`
 * is off in this repo, so indexing `SOURCE_TIER_LABELS` with a value that
 * turns out to be `needs_review` yields an empty string — a source rendered
 * with no visible provenance, the one outcome the tier policy forbids.
 */
export interface DossierSource {
  sourceKey: SourceKey;
  title: string;
  authors: string[];
  publicationYear: number | null;
  publisher: string | null;
  url: string | null;
  standing: SourceTier | "needs_review";
  sourceKind: StructuredSourceKind;
  /** What this citation actually supports — and what it leaves open. */
  notes: string;
  /**
   * The Wikipedia language editions the claim was first met in, if any.
   *
   * Wikipedia is not a source: a primary source found through it is cited at
   * its own tier, by its own URL, with the editions crossed recorded here so
   * the chain stays auditable. Emptying this array is what "remonter à la
   * source primaire" means, and `nommerSources.test.ts` reads it — a chapter
   * cannot ship while any of its sources still carries one.
   */
  discoveredVia: string[];
}

/**
 * A number the dossier prints, and where it came from.
 *
 * Three branches, because the dossier genuinely has three kinds of number and
 * the atlas charter §4 requires the interface to say which is which.
 *
 * There is deliberately no "read from the database at render" branch. The
 * database and the git corpus disagree — the name index deduplicates spellings,
 * so it answers 3,8 exonyms per endonym where the fiches answer 4 — and a
 * dossier that quoted whichever number the page happened to reach would be
 * unciteable. The corpus is the editorial source of truth, so the dossier
 * counts it, and the suite replays the count.
 */
export type CorpusFigure =
  | {
      /** Reproducible from `dataset/source/afrik/` by the stated command. */
      kind: "counted";
      figureKey: FigureKey;
      label: string;
      value: number;
      method: string;
      /** ISO date the count was taken. */
      countedOn: string;
    }
  | {
      /**
       * A human reading of free prose — not a measurement of the corpus.
       * The caveat is published with the figure, verbatim.
       */
      kind: "read";
      figureKey: FigureKey;
      label: string;
      value: number;
      method: string;
      readOn: string;
      caveat: string;
    }
  | {
      /** The corpus cannot produce this figure, and the dossier says so. */
      kind: "missing";
      figureKey: FigureKey;
      label: string;
      reason: string;
    };
