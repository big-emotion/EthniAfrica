import { describe, expect, it } from "vitest";

import { resolveRetiredSectionPath } from "@/lib/retiredSectionPaths";
import { getLocalizedRoute, getStaticPageRoute } from "@/lib/routing";
import { getSiteTree, getSiteTreePaths } from "@/lib/siteTree";

describe("getSiteTree — one browsing rubric (ETNI-2205)", () => {
  /**
   * This tree feeds both `/fr/plan-du-site` and `sitemap.xml`, and it is the
   * sitemap's only source — a page absent here is a page no crawler is told
   * about, so the atlas hub has to be named here to be crawled.
   */
  // @req REQ-114
  it("opens the corpus rubric on the atlas hub", () => {
    const corpus = getSiteTree("fr").find((section) => section.id === "corpus");

    expect(corpus?.links[0]?.href).toBe(getLocalizedRoute("fr", "atlasHub"));
  });

  // The removed sections answer with a redirect now; listing one would send
  // a reader, or a crawler, through a 308 to a page the plan never named.
  // @req REQ-110
  it("lists no address in a removed section", () => {
    const hrefs = getSiteTree("fr").flatMap((section) =>
      section.links.map((link) => link.href)
    );

    expect(
      hrefs.filter((href) => resolveRetiredSectionPath(href) !== null)
    ).toEqual([]);
  });
});

describe("getSiteTree — Notre démarche (ETNI-2133)", () => {
  // @req REQ-132
  it("lists the public page under Le site and includes it in sitemap paths", () => {
    const tree = getSiteTree("fr");
    const site = tree.find((section) => section.id === "le-site");
    const href = getLocalizedRoute("fr", "approach");

    expect(site?.links.map((link) => link.href)).toContain(href);
    expect(getSiteTreePaths("fr")).toContain(href);
  });
});

// The languages and patronymes index pages (ETNI-1795) ship in the same
// atlas section as families/peoples/countries — a page nobody can navigate
// to is not browsable (ETNI-1801).
describe("getSiteTree — the corpus section lists languages and patronymes", () => {
  // @req REQ-139
  it("links to the languages index, in AFRIK hierarchy order", () => {
    const corpus = getSiteTree("fr").find((section) => section.id === "corpus");
    const hrefs = corpus?.links.map((link) => link.href) ?? [];

    const languagesHref = getLocalizedRoute("fr", "languages");
    expect(hrefs).toContain(languagesHref);
    // Family -> language -> people -> country: languages sits right after
    // families, ahead of peoples and countries.
    expect(hrefs.indexOf(languagesHref)).toBe(
      hrefs.indexOf(getLocalizedRoute("fr", "families")) + 1
    );
    expect(hrefs.indexOf(languagesHref)).toBeLessThan(
      hrefs.indexOf(getLocalizedRoute("fr", "peoples"))
    );
  });

  // @req REQ-139
  it("links to the patronymes index with a French note", () => {
    const corpus = getSiteTree("fr").find((section) => section.id === "corpus");
    const patronymesLink = corpus?.links.find(
      (link) => link.href === getLocalizedRoute("fr", "patronymes")
    );

    expect(patronymesLink).toBeDefined();
    expect(patronymesLink?.note?.trim().length ?? 0).toBeGreaterThan(0);
  });

  // Same rubric-in-sitemap treatment as families/peoples/countries: the tree
  // feeds src/app/sitemap.ts too, so a reachable hub route is a crawlable one.
  // @req REQ-139
  it("carries the languages and patronymes hub routes into the sitemap paths", () => {
    const paths = getSiteTreePaths("fr");

    expect(paths).toContain(getLocalizedRoute("fr", "languages"));
    expect(paths).toContain(getLocalizedRoute("fr", "patronymes"));
  });
});

describe("getSiteTree — the assistant install page", () => {
  // @req REQ-110
  it("lists the page under Participer and in the sitemap paths", () => {
    const section = getSiteTree("fr").find((item) => item.id === "participer");
    const href = getStaticPageRoute("fr", "assistant");

    expect(section?.links.map((link) => link.href)).toContain(href);
    expect(getSiteTreePaths("fr")).toContain(href);
  });
});
