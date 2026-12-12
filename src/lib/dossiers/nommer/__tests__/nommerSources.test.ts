import { describe, expect, it } from "vitest";

import { NOMMER_BIBLIOGRAPHY } from "@/lib/dossiers/nommer/bibliography";
import { SOURCE_TIERS } from "@/types/sources";

/**
 * Sources that still rest on Wikipedia, named one by one.
 *
 * Wikipedia is not a source: a primary source found through it is cited at
 * its own tier, by its own URL, with the editions crossed recorded in the
 * entry's `notes`. Until that walk-back is done for a given work, its key
 * sits here.
 *
 * The dossier still ships `editorialReadiness: "ready"`, and the distinction
 * is deliberate. Readiness asks whether the corpus behind a module is worth a
 * reader's trip; this set asks whether every citation has reached its primary
 * work. A chapter that is written, sourced and visibly tiered is worth the
 * trip — and each entry that has not been walked back carries « En attente
 * d'examen » on the page, which is the reader telling the reader, rather than
 * the module hiding behind « Bientôt ».
 *
 * The set may only shrink. Adding a key is adding a citation the atlas cannot
 * yet stand behind, and the suite makes that an explicit, reviewable edit
 * rather than something that happens by writing a paragraph.
 */
const AWAITING_PRIMARY_SOURCE = new Set([
  "san-council-2003",
  "native-administration-act-1927",
  "drewal-2012",
  "nala-damajanti",
  "mami-wata-pidgin",
]);

describe("the Nommer dossier's sources", () => {
  // @req REQ-113
  it("keys every work by its own key and says what it supports", () => {
    for (const [key, source] of Object.entries(NOMMER_BIBLIOGRAPHY)) {
      expect(source.sourceKey, key).toBe(key);
      expect(source.title, key).not.toBe("");
      expect(source.notes, key).not.toBe("");
    }
  });

  // `standing` is typed `SourceTier | "needs_review"` so it can only ever be
  // handed to `sourceStandingLabel`. This asserts the values themselves,
  // because `strictNullChecks` is off and a typo would type-check.
  // @req REQ-113
  it("gives every work a standing the tier vocabulary knows", () => {
    const allowed = new Set<string>([...SOURCE_TIERS, "needs_review"]);
    for (const [key, source] of Object.entries(NOMMER_BIBLIOGRAPHY)) {
      expect(allowed.has(source.standing), `${key} → ${source.standing}`).toBe(
        true
      );
    }
  });

  // @req REQ-113
  it("cites a resolvable address, or none at all", () => {
    for (const [key, source] of Object.entries(NOMMER_BIBLIOGRAPHY)) {
      if (source.url === null) continue;
      expect(source.url.startsWith("https://"), `${key} → ${source.url}`).toBe(
        true
      );
    }
  });

  // The gate. A work that still rests on Wikipedia has to be named in the
  // exemption above — which is what makes the walk-back visible in a diff
  // instead of being something a reviewer has to remember to look for.
  // @req REQ-113
  it("names every work that still rests on Wikipedia", () => {
    const resting = Object.values(NOMMER_BIBLIOGRAPHY)
      .filter((source) => source.discoveredVia.length > 0)
      .map((source) => source.sourceKey);

    for (const key of resting) {
      expect(
        AWAITING_PRIMARY_SOURCE.has(key),
        `${key} rests on Wikipedia but is not in AWAITING_PRIMARY_SOURCE`
      ).toBe(true);
    }
  });

  // The other half: an exemption for a work that no longer needs one is an
  // exemption that would let the next one in unnoticed.
  // @req REQ-113
  it("carries no exemption for a work that no longer needs one", () => {
    for (const key of AWAITING_PRIMARY_SOURCE) {
      const source = NOMMER_BIBLIOGRAPHY[key];
      expect(
        source,
        `${key} is exempted but not in the bibliography`
      ).toBeDefined();
      expect(
        source.discoveredVia.length > 0 || source.standing === "needs_review",
        `${key} no longer needs its exemption — remove it`
      ).toBe(true);
    }
  });
});
