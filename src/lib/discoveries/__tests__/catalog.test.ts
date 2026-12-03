import { describe, expect, it } from "vitest";

import { getNameAnswerRoute } from "@/lib/routing";

import {
  discoveryPath,
  eligiblePublications,
  type DiscoveryPublication,
} from "../catalog";

const photo = {
  src: "/images/anecdotes/burkina-faso.jpg",
  filePage: "https://commons.wikimedia.org/wiki/File:Example.jpg",
  credit: "Example, public domain",
  licence: "public-domain" as const,
};

function item(
  id: string,
  overrides: Partial<DiscoveryPublication> = {}
): DiscoveryPublication {
  return {
    id,
    kind: "anecdote",
    status: "published",
    slug: { fr: `${id}-fr` },
    title: { fr: `Titre ${id}` },
    description: { fr: `Résumé ${id}` },
    source: {
      title: "Source",
      url: "https://example.org/source",
      tier: "referenced",
    },
    image: photo,
    ...overrides,
  };
}

describe("Découvertes publication contracts", () => {
  // ETNI-2205 removed the discoveries feed, so a short is read on the result
  // page of the name it explains, or on the home page when it explains none.
  // @req REQ-180
  it("sends a short to the result page of the name it explains", () => {
    const publication = item("video:origine-du-nom-mande", {
      slug: { fr: "origine-du-nom-mande" },
    });
    expect(discoveryPath("fr", publication)).toBe(
      getNameAnswerRoute("fr", "mandé")
    );
  });

  // @req REQ-180
  it("sends a short that explains no corpus name to the home page", () => {
    expect(discoveryPath("fr", item("unknown"))).toBe("/fr");
  });

  // @req REQ-180
  it("excludes draft, untitled, unsourced and uncleared items independently", () => {
    const ready = item("ready");
    const records = [
      ready,
      item("draft", { status: "draft" }),
      item("untitled", { title: { fr: "" } }),
      item("unsourced", { source: undefined }),
      item("no-original", {
        image: { ...photo, filePage: "" },
      }),
      item("no-rights", {
        image: { ...photo, licence: "unknown" },
      }),
    ];
    expect(eligiblePublications(records).map((entry) => entry.id)).toEqual([
      "ready",
    ]);
  });

  // A proverb may stand while its photo is still being sourced, but a photo it
  // does carry is held to the same clearance as every other kind's.
  // @req REQ-180
  it("lets a proverb stand without a photo and still refuses an anecdote without one", () => {
    const records = [
      item("proverb", { kind: "proverb", image: undefined }),
      item("anecdote-no-photo", { image: undefined }),
    ];
    expect(eligiblePublications(records).map((entry) => entry.id)).toEqual([
      "proverb",
    ]);
  });

  // @req REQ-180
  it("refuses a proverb whose photo has no cleared licence or no file page", () => {
    const records = [
      item("cleared", { kind: "proverb", image: photo }),
      item("unknown-licence", {
        kind: "proverb",
        image: { ...photo, licence: "unknown" },
      }),
      item("no-file-page", {
        kind: "proverb",
        image: { ...photo, filePage: undefined },
      }),
    ];
    expect(eligiblePublications(records).map((entry) => entry.id)).toEqual([
      "cleared",
    ]);
  });

  // @req REQ-180
  it("rejects ambiguous or unsafe publication slugs", () => {
    const entries = [
      item("safe"),
      item("duplicate", { slug: { fr: "safe-fr" } }),
      item("nested", { slug: { fr: "nested/path" } }),
      item("reserved", { slug: { fr: ".." } }),
    ];
    expect(eligiblePublications(entries).map((entry) => entry.id)).toEqual([
      "safe",
    ]);
  });
});

const frames = [
  {
    src: "/images/discoveries/carousel/exemple/1.jpg",
    width: 1080,
    height: 1350,
    alt: { fr: "Première carte", en: "First card" },
  },
  {
    src: "/images/discoveries/carousel/exemple/2.jpg",
    width: 1080,
    height: 1350,
    alt: { fr: "Deuxième carte", en: "Second card" },
  },
];

// The cover carries the credit and the licence, as it does for an anecdote;
// what a carousel does not have is a file page, because the frames are the
// project's own render and their original is this publication.
const cover = {
  src: "/images/discoveries/carousel/exemple/1.jpg",
  credit: "EthniAfrica, CC BY-SA 4.0",
  licence: "cc-by-sa" as const,
};

describe("Découvertes carousels", () => {
  // @req REQ-180
  it("publishes a carousel on its own frames, without the file page an outside photo owes", () => {
    const entry = item("carousel:exemple", {
      kind: "carousel",
      slug: { fr: "serie-exemple-fr" },
      image: cover,
      carousel: { frames },
    });

    expect(eligiblePublications([entry]).map((one) => one.id)).toEqual([
      "carousel:exemple",
    ]);
  });

  // A single frame renders a track with nowhere to go, and publishing it
  // would promise the reader a series the publication does not have.
  // @req REQ-180
  it("withholds a carousel of one frame", () => {
    const entry = item("carousel:seule", {
      kind: "carousel",
      slug: { fr: "serie-seule-fr" },
      image: cover,
      carousel: { frames: [frames[0]] },
    });

    expect(eligiblePublications([entry])).toEqual([]);
  });

  // @req REQ-180
  it("withholds a carousel whose frames are not all described", () => {
    const entry = item("carousel:muet", {
      kind: "carousel",
      slug: { fr: "serie-muet-fr" },
      image: cover,
      carousel: {
        frames: [frames[0], { ...frames[1], alt: { fr: "" } }],
      },
    });

    expect(eligiblePublications([entry])).toEqual([]);
  });

  // @req REQ-180
  it("withholds a carousel that declares the kind and carries no frames at all", () => {
    const entry = item("carousel:vide", {
      kind: "carousel",
      slug: { fr: "serie-vide-fr" },
      image: cover,
    });

    expect(eligiblePublications([entry])).toEqual([]);
  });
});
