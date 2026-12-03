import { describe, expect, it } from "vitest";

import { searchFeedCopy } from "@/lib/i18n/copy/searchFeed";
import { buildFeedLenses, defaultFeedLens } from "@/lib/search/searchLenses";

const labels = searchFeedCopy.fr.filters;

describe("feed lenses", () => {
  // A tab that opens onto nothing is a promise the page cannot keep, so a
  // lens with no content is not offered rather than offered with a zero.
  // @req REQ-178
  it("offers « Tout » alone when nothing else has content", () => {
    expect(buildFeedLenses({ fiches: 0 }, labels)).toEqual([
      { id: "all", label: "Tout" },
    ]);
  });

  // @req REQ-178
  it("lists the fiches lens with its count when fiches were found", () => {
    expect(buildFeedLenses({ fiches: 98 }, labels)).toEqual([
      { id: "all", label: "Tout" },
      { id: "fiches", label: "Fiches", count: 98 },
    ]);
  });

  // REQ-198: the name-history timeline opens the page, ahead of « Tout ».
  // @req REQ-198
  it("puts the timeline first, without a count, when a name history exists", () => {
    expect(
      buildFeedLenses({ timeline: 1, fiches: 3 }, labels).map(
        ({ id, count }) => [id, count]
      )
    ).toEqual([
      ["timeline", undefined],
      ["all", undefined],
      ["fiches", 3],
    ]);
  });

  // A subject with no name history keeps the answer as its default (operator
  // ruling, ETNI-2012 review): the guard is a safety net, since every subject
  // is meant to carry one.
  // @req REQ-198
  it("opens on the timeline only when a name history exists", () => {
    expect(defaultFeedLens(1)).toBe("timeline");
    expect(defaultFeedLens(0)).toBe("all");
  });
});
