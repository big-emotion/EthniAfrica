import { describe, expect, it } from "vitest";

import * as routing from "@/lib/routing";
import {
  PAGE_TYPES,
  STATIC_PAGE_SLUGS,
  getCountryRoute,
  getFamilyRoute,
  getLanguageFromRoute,
  getLocalizedRoute,
  getNameAnswerRoute,
  getPageFromRoute,
  getPatronymeRoute,
  getPeopleLinksRoute,
  getPeopleRoute,
  getPersonRoute,
  getSourceRoute,
  getStaticPageRoute,
  resolveCountryDeepLink,
  resolveFamilyDeepLink,
  resolvePeopleDeepLink,
} from "@/lib/routing";

describe("entity routes (ContextTriad, ETNI-818)", () => {
  // @req REQ-091
  it("builds a localized country fiche href", () => {
    expect(getCountryRoute("fr", "NGA")).toBe("/fr/atlas/pays/NGA");
  });

  // @req REQ-091
  it("builds a localized language-family fiche href", () => {
    expect(getFamilyRoute("fr", "FLG_NIGER_CONGO")).toBe(
      "/fr/atlas/familles/FLG_NIGER_CONGO"
    );
  });

  // @req REQ-097
  it("builds a localized people fiche href", () => {
    expect(getPeopleRoute("fr", "PPL_YORUBA")).toBe(
      "/fr/atlas/peuples/PPL_YORUBA"
    );
  });

  // @req REQ-097 FR72
  it("builds a localized people links (liens) fiche href", () => {
    expect(getPeopleLinksRoute("fr", "PPL_YORUBA")).toBe(
      "/fr/atlas/peuples/PPL_YORUBA/liens"
    );
  });

  // @req REQ-133
  it("builds a localized patronyme fiche href", () => {
    expect(getPatronymeRoute("fr", "PAT_KEITA")).toBe(
      "/fr/atlas/noms/PAT_KEITA"
    );
  });

  // @req REQ-126
  it("builds a localized person fiche href", () => {
    expect(getPersonRoute("fr", "PER_DELAFOSSE")).toBe(
      "/fr/atlas/personnes/PER_DELAFOSSE"
    );
  });

  /**
   * Sources carry no axis prefix — no hub lists them, so nesting one would
   * invent an ancestor the menu never offers.
   */
  // @req REQ-092
  it("builds a source href on the identifier, without an axis prefix", () => {
    expect(getSourceRoute("fr", "11111111-1111-1111-1111-111111111111")).toBe(
      "/fr/sources/11111111-1111-1111-1111-111111111111"
    );
  });
});

describe("Notre démarche page type (ETNI-2133)", () => {
  // @req REQ-132
  it("resolves the approved French slug in both directions", () => {
    expect(getLocalizedRoute("fr", "approach")).toBe("/fr/notre-demarche");
    expect(getPageFromRoute("/fr/notre-demarche")).toBe("approach");
  });
});

describe("access-mode hub page types (REQ-114)", () => {
  // @req REQ-114
  it("round-trips the atlas hub slug", () => {
    expect(getLocalizedRoute("fr", "atlasHub")).toBe("/fr/atlas");
    expect(getPageFromRoute("/fr/atlas")).toBe("atlasHub");
  });

  // ETNI-2205 removed the dossiers and games hubs; the proxy redirects their
  // addresses, so no page type may still claim them.
  // @req REQ-114
  it("answers no page type for a retired hub address", () => {
    expect(getPageFromRoute("/fr/dossiers")).toBeNull();
    expect(getPageFromRoute("/fr/jeux")).toBeNull();
  });

  // The axis slug is a verb and the resource slug a noun, so the two can
  // no longer shadow each other the way peuples-hub/peuples once could.
  // @req REQ-114
  it("keeps an axis route distinct from the resource pages it groups", () => {
    expect(getPageFromRoute("/fr/atlas/peuples")).toBe("peoples");
    expect(getPageFromRoute("/fr/atlas/peuples/PPL_YORUBA")).toBe("peoples");
    expect(getPageFromRoute("/fr/atlas")).toBe("atlasHub");
  });
});

describe("glossary page type", () => {
  // @req REQ-091
  it("resolves the glossary at the root, on no axis", () => {
    expect(getLocalizedRoute("fr", "glossary")).toBe("/fr/glossaire");
  });
});

describe("people deep link (the retired ?people= directory form)", () => {
  // @req REQ-097
  it("sends a people query to that people's fiche", () => {
    expect(resolvePeopleDeepLink("fr", { people: "PPL_YORUBA" })).toBe(
      "/fr/atlas/peuples/PPL_YORUBA"
    );
  });

  // @req REQ-097
  it("leaves a directory with no people query alone", () => {
    expect(resolvePeopleDeepLink("fr", {})).toBeNull();
    expect(resolvePeopleDeepLink("fr", { people: "" })).toBeNull();
  });

  // @req REQ-097
  it("ignores a repeated people query rather than picking one of them", () => {
    expect(
      resolvePeopleDeepLink("fr", { people: ["PPL_YORUBA", "PPL_ZULU"] })
    ).toBeNull();
  });

  // @req REQ-097
  it("does not answer for another entity's query", () => {
    expect(resolvePeopleDeepLink("fr", { country: "NGA" })).toBeNull();
  });

  // Same guard as the country form: two leading slashes make a browser read
  // the rest as a host, so an unencoded identifier would make this an open
  // redirect.
  // @req REQ-097
  it("encodes the identifier, so a crafted query cannot leave the site", () => {
    expect(resolvePeopleDeepLink("fr", { people: "//evil.com" })).toBe(
      "/fr/atlas/peuples/%2F%2Fevil.com"
    );
  });
});

describe("country deep link (the retired ?country= directory form)", () => {
  // @req REQ-091
  it("sends a country query to that country's fiche", () => {
    expect(resolveCountryDeepLink("fr", { country: "NGA" })).toBe(
      "/fr/atlas/pays/NGA"
    );
  });

  // @req REQ-091
  it("leaves a directory with no country query alone", () => {
    expect(resolveCountryDeepLink("fr", {})).toBeNull();
    expect(resolveCountryDeepLink("fr", { country: "" })).toBeNull();
  });

  // @req REQ-091
  it("ignores a repeated country query rather than picking one of them", () => {
    expect(
      resolveCountryDeepLink("fr", { country: ["NGA", "KEN"] })
    ).toBeNull();
  });

  // @req REQ-091
  it("does not answer for another entity's query", () => {
    expect(resolveCountryDeepLink("fr", { people: "PPL_YORUBA" })).toBeNull();
  });

  // Two leading slashes make a browser read the rest as a host, so an
  // unencoded identifier would turn this redirect into an open one. The
  // encoding is the guard, and this is what keeps it.
  // @req REQ-091
  it("encodes the identifier, so a crafted query cannot leave the site", () => {
    expect(resolveCountryDeepLink("fr", { country: "//evil.com" })).toBe(
      "/fr/atlas/pays/%2F%2Fevil.com"
    );
  });

  // An unknown identifier is not this function's business: the fiche route
  // answers it with a 404, which is honest. Validating the shape here would
  // swallow a typo into the directory listing instead.
  // @req REQ-091
  it("forwards an identifier it does not recognise", () => {
    expect(resolveCountryDeepLink("fr", { country: "XYZ" })).toBe(
      "/fr/atlas/pays/XYZ"
    );
  });
});

describe("family deep link (the retired ?family= directory form)", () => {
  // @req REQ-091
  it("sends a family query to that family's fiche", () => {
    expect(resolveFamilyDeepLink("fr", { family: "FLG_NIGER_CONGO" })).toBe(
      "/fr/atlas/familles/FLG_NIGER_CONGO"
    );
  });

  // @req REQ-091
  it("leaves a directory with no family query alone", () => {
    expect(resolveFamilyDeepLink("fr", {})).toBeNull();
    expect(resolveFamilyDeepLink("fr", { family: "" })).toBeNull();
  });

  // @req REQ-091
  it("ignores a repeated family query rather than picking one of them", () => {
    expect(
      resolveFamilyDeepLink("fr", { family: ["FLG_NILO_SAHARAN", "FLG_KHOE"] })
    ).toBeNull();
  });

  // The families directory read its own query and forwarded the identifier
  // raw, which is the open redirect the country and people forms had already
  // closed. Sharing their resolver is what closes it here too.
  // @req REQ-091
  it("encodes the identifier, so a crafted query cannot leave the site", () => {
    expect(resolveFamilyDeepLink("fr", { family: "//evil.com" })).toBe(
      "/fr/atlas/familles/%2F%2Fevil.com"
    );
  });
});

describe("deep links read from a URLSearchParams", () => {
  // A client component gets its query as URLSearchParams, a server component
  // as a plain object. One resolver reads both shapes, so the encoding rule
  // cannot be reimplemented — badly — on the client side of the same
  // redirect, which is exactly how the families directory came to forward
  // `?family=` raw.
  // @req REQ-091
  it("resolves each entity's fiche from a URLSearchParams", () => {
    expect(
      resolveCountryDeepLink("fr", new URLSearchParams("country=NGA"))
    ).toBe("/fr/atlas/pays/NGA");
    expect(
      resolvePeopleDeepLink("fr", new URLSearchParams("people=PPL_YORUBA"))
    ).toBe("/fr/atlas/peuples/PPL_YORUBA");
    expect(
      resolveFamilyDeepLink("fr", new URLSearchParams("family=FLG_KHOE"))
    ).toBe("/fr/atlas/familles/FLG_KHOE");
  });

  // @req REQ-091
  it("applies the same encoding rule to a URLSearchParams query", () => {
    expect(
      resolveFamilyDeepLink("fr", new URLSearchParams("family=//evil.com"))
    ).toBe("/fr/atlas/familles/%2F%2Fevil.com");
  });

  // @req REQ-091
  it("ignores an absent, empty or repeated URLSearchParams query", () => {
    expect(resolveCountryDeepLink("fr", new URLSearchParams())).toBeNull();
    expect(
      resolveCountryDeepLink("fr", new URLSearchParams("country="))
    ).toBeNull();
    expect(
      resolveCountryDeepLink(
        "fr",
        new URLSearchParams("country=NGA&country=KEN")
      )
    ).toBeNull();
  });
});

describe("page-type round trip", () => {
  // The contract the URL migration rests on: every page is addressed by one
  // slug, and that slug names the page back. Nesting a slug under an axis
  // segment preserves it only while the longest-match rule keeps picking the
  // deepest one, and this is what will say so when it stops.
  // @req REQ-091
  it("resolves every page type back from the route it builds", () => {
    for (const page of PAGE_TYPES) {
      expect(getPageFromRoute(getLocalizedRoute("fr", page))).toBe(page);
    }
  });

  // @req REQ-091
  it("keeps a page's sub-routes on that page", () => {
    for (const page of PAGE_TYPES) {
      expect(
        getPageFromRoute(`${getLocalizedRoute("fr", page)}/PPL_YORUBA`)
      ).toBe(page);
    }
  });

  // @req REQ-091
  it("gives every page type a slug of its own", () => {
    const routes = PAGE_TYPES.map((page) => getLocalizedRoute("fr", page));
    expect(new Set(routes).size).toBe(PAGE_TYPES.length);
  });

  // A helper answering "which page is this" with the pathname's second
  // segment is wrong the moment a page lives under an axis: it would answer
  // "atlas" for every Explorer page. Nothing may bring it back.
  // @req REQ-091
  it("exposes no helper that reads a page from a bare path segment", () => {
    expect(Object.keys(routing)).not.toContain("getSlugFromRoute");
  });
});

// ---------------------------------------------------------------------------
// The French vocabulary
// ---------------------------------------------------------------------------

describe("the French slugs", () => {
  // @req REQ-141
  it("keeps the French vocabulary byte-identical", () => {
    expect(getLocalizedRoute("fr", "countries")).toBe("/fr/atlas/pays");
    expect(getLocalizedRoute("fr", "patronymes")).toBe("/fr/atlas/noms");
  });

  // @req REQ-141
  it("resolves every page type back from its route", () => {
    for (const page of PAGE_TYPES) {
      expect(getPageFromRoute(getLocalizedRoute("fr", page))).toBe(page);
      expect(
        getPageFromRoute(`${getLocalizedRoute("fr", page)}/PPL_YORUBA`)
      ).toBe(page);
    }
  });

  // The retired English words resolve to nothing here: the proxy redirects
  // them before a page is ever asked.
  // @req REQ-140
  it("reads French off a route and nothing else", () => {
    expect(getLanguageFromRoute("/fr")).toBe("fr");
    expect(getLanguageFromRoute("/en/atlas/peoples")).toBeNull();
    expect(getLanguageFromRoute("/es/pays")).toBeNull();
    expect(getLanguageFromRoute("/")).toBeNull();
    expect(getPageFromRoute("/en/atlas/peoples")).toBeNull();
    expect(getPageFromRoute("/fr/atlas/countries")).toBe("atlasHub");
  });

  // @req REQ-141
  it("gives no two page types the same slug", () => {
    const routes = PAGE_TYPES.map((page) => getLocalizedRoute("fr", page));
    expect(new Set(routes).size).toBe(PAGE_TYPES.length);
  });
});

describe("static pages outside the page types (REQ-141)", () => {
  // @req REQ-141
  it("addresses each static page", () => {
    expect(STATIC_PAGE_SLUGS.fr).toEqual({
      legalNotice: "mentions-legales",
      dataPolicy: "politique-de-donnees",
      accessibility: "accessibilite",
      sitemap: "plan-du-site",
      reports: "signalements",
      contact: "contact",
      contribute: "contribute",
      assistant: "assistant",
      reportError: "report-error",
      admin: "admin",
      account: "compte",
    });
  });

  // @req REQ-141
  it("composes a static page route", () => {
    expect(getStaticPageRoute("fr", "legalNotice")).toBe(
      "/fr/mentions-legales"
    );
    expect(getStaticPageRoute("fr", "contact")).toBe("/fr/contact");
  });
});

// ---------------------------------------------------------------------------
// The address of an answered name (REQ-200, DEC-074)
// ---------------------------------------------------------------------------

describe("the address of an answered name", () => {
  // ɓ is a letter of Fulfulde, not an accent: the address keeps it, encoded.
  // @req REQ-200
  it("keeps ɓ, lower-cased and percent-encoded", () => {
    expect(getNameAnswerRoute("fr", "Fulɓe")).toBe(
      "/fr/atlas/recherche/ful%C9%93e"
    );
  });

  // @req REQ-200
  it("gives case variants one address", () => {
    expect(getNameAnswerRoute("fr", "fulɓe")).toBe(
      getNameAnswerRoute("fr", "Fulɓe")
    );
    expect(getNameAnswerRoute("fr", "FULƁE")).toBe(
      getNameAnswerRoute("fr", "Fulɓe")
    );
  });

  // A decomposed « é » typed on one keyboard and a composed one typed on
  // another are the same letter, so they must not make two addresses.
  // @req REQ-200
  it("composes the form before encoding it", () => {
    expect(getNameAnswerRoute("fr", "Traoré")).toBe(
      "/fr/atlas/recherche/traor%C3%A9"
    );
    expect(getNameAnswerRoute("fr", "Traoré")).toBe(
      "/fr/atlas/recherche/traor%C3%A9"
    );
  });

  // The address lives under the search page, so the page it belongs to is
  // still the search: the trail and the header read it as such.
  // @req REQ-200
  it("is read back as the search page", () => {
    expect(getPageFromRoute(getNameAnswerRoute("fr", "Lingala"))).toBe(
      "search"
    );
  });
});
