/**
 * Every public page declares its head (REQ-141).
 *
 * The contract walks every `page.tsx` under `src/app/[lang]` — except the
 * authenticated console and the one-shot verification page, which are
 * nobody's to index — renders each page's `generateMetadata`, and holds it
 * to what a French-only site owes a crawler:
 *
 *   · an absolute canonical on the canonical domain, under `/fr`;
 *   · no hreflang cluster — there is no other language to point at;
 *   · `noindex` only on the pages indexed nowhere;
 *   · a French Open Graph locale.
 *
 * A page this file does not know is a failure, on purpose: a new route
 * registers itself here or ships without a head.
 */

import { readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import type { Metadata } from "next";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { CANONICAL_DOMAIN } from "@/lib/brand";
import { getLocalizedRoute, getNameAnswerRoute } from "@/lib/routing";
import { OG_LOCALE } from "@/lib/seo/pageHead";
import type { Language } from "@/types/shared";

// Each fiche's `generateMetadata` also decides whether the entity exists,
// which is a database read. The stubs answer it so the walk never touches
// Supabase; what they answer with is what the fiche-seo baseline uses.
vi.mock("@/api/v2/services/countryService", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getCountryById: async (id: string) => ({ id, nameFr: id }),
}));

vi.mock("@/api/v2/services/peopleService", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPeopleById: async (id: string) => ({ id, nameFr: id, nameMain: id }),
}));

vi.mock("@/api/v2/services/languageFamilyService", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getLanguageFamilyById: async (id: string) => ({ id, nameFr: id }),
}));

// The language fiche joined them when its head started naming the fiche
// (REQ-091): its `generateMetadata` read nothing before, so it was the one
// route here that reached Supabase for real.
vi.mock("@/api/v2/services/languageService", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getLanguageById: async (id: string) => ({
    id,
    name: id,
    family: { id: "FLG_TEST", name: "Bantou" },
    speakingPeoples: [],
  }),
}));

vi.mock("@/api/v2/services/patronymes", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPatronymeById: async (id: string) => ({
    id,
    nameMain: id,
    nameSystem: "clan_name",
    casteOrSocialFunction: null,
    content: { sources: [{ title: "Bamadaba", tier: "referenced" }] },
    associatedPeoples: [],
    associatedCountries: [],
    bearers: [],
    alliances: [],
  }),
}));

vi.mock("@/api/v2/services/places", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPlaceById: async (id: string) => ({
    id,
    nameMain: id,
    summary: "",
    country: { id: "CIV", name: null },
  }),
}));

vi.mock("@/api/v2/services/sources", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSourceById: async () => null,
}));

// A name's address decides from the corpus whether it has one; « Lingala »
// does here, as it does in the corpus.
vi.mock("@/api/v2/services/nameAddresses", () => ({
  resolveNameAddress: async (segment: string) =>
    segment === "lingala" ? { spelling: "Lingala", isAddress: true } : null,
}));

// The doctrine article renders MDX through a server-only package with no
// runtime outside the Next build; its head never touches it.
vi.mock("next-mdx-remote/rsc", () => ({ MDXRemote: () => null }));
vi.mock("remark-gfm", () => ({ default: () => undefined }));

const ROUTES_ROOT = resolve(__dirname, "..");

/** Routes outside the contract: authenticated, or a one-shot token page. */
const OUTSIDE = [/^admin(\/|$)/, /^compte(\/|$)/, /^signalements\/verifier$/];

// The surface a route belongs to, or "unindexed" for a page indexed
// nowhere: canonical only, and `noindex`.
type Expectation = { surface: string };

interface RouteFixture {
  params?: Record<string, string | string[]>;
  searchParams?: Record<string, string>;
  expectation: Expectation;
}

const SOURCE_UUID = "1f2c7c0e-6d0b-4e7f-9d1a-3b2c4d5e6f70";

/** Every page under `[lang]`, by its route directory, with what to call it with. */
const FIXTURES: Record<string, RouteFixture> = {
  "": { expectation: { surface: "home" } },
  about: { expectation: { surface: "about" } },
  "notre-demarche": { expectation: { surface: "approach" } },
  accessibilite: { expectation: { surface: "accessibility" } },
  assistant: { expectation: { surface: "assistant" } },
  "atlas/familles": { expectation: { surface: "families" } },
  "atlas/familles/[slug]": {
    params: { slug: "FLG_BANTU" },
    expectation: { surface: "fiche" },
  },
  "atlas/langues": { expectation: { surface: "languages" } },
  "atlas/langues/[slug]": {
    params: { slug: "yor" },
    expectation: { surface: "fiche" },
  },
  "atlas/lieux/[slug]": {
    params: { slug: "LOC_GAGNOA" },
    expectation: { surface: "fiche" },
  },
  "atlas/noms": { expectation: { surface: "patronymes" } },
  "atlas/noms/[slug]": {
    params: { slug: "PAT_KEITA" },
    expectation: { surface: "fiche" },
  },
  "atlas/pays": { expectation: { surface: "countries" } },
  "atlas/pays/[slug]": {
    params: { slug: "BEN" },
    expectation: { surface: "fiche" },
  },
  "atlas/peuples": { expectation: { surface: "peoples" } },
  "atlas/peuples/[slug]": {
    params: { slug: "PPL_YORUBA" },
    expectation: { surface: "fiche" },
  },
  "atlas/peuples/[slug]/liens": {
    params: { slug: "PPL_YORUBA" },
    expectation: { surface: "fiche" },
  },
  "atlas/recherche/(reading)": { expectation: { surface: "search" } },
  "atlas/recherche/[name]": {
    params: { name: "lingala" },
    expectation: { surface: "nameAddress" },
  },
  "atlas/(hub)": { expectation: { surface: "atlasHub" } },
  contact: { expectation: { surface: "contact" } },
  contribute: { expectation: { surface: "contribute" } },
  doctrine: { expectation: { surface: "doctrine" } },
  "doctrine/[slug]": {
    params: { slug: "classifications-contestees" },
    expectation: { surface: "doctrine" },
  },
  glossaire: { expectation: { surface: "glossary" } },
  "mentions-legales": { expectation: { surface: "legalNotice" } },
  "plan-du-site": { expectation: { surface: "sitemap" } },
  "politique-de-donnees": { expectation: { surface: "dataPolicy" } },
  "report-error": { expectation: { surface: "unindexed" } },
  signalements: { expectation: { surface: "reports" } },
  "signalements/[slug]": {
    params: { slug: "flag-abc123" },
    expectation: { surface: "reports" },
  },
  sources: { expectation: { surface: "sources" } },
  "sources/[id]": {
    params: { id: SOURCE_UUID },
    expectation: { surface: "unindexed" },
  },
};

function pageRoutes(directory = ROUTES_ROOT, found: string[] = []): string[] {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      pageRoutes(path, found);
    } else if (entry.name === "page.tsx") {
      found.push(relative(ROUTES_ROOT, directory));
    }
  }
  return found.sort();
}

const ROUTES = pageRoutes().filter(
  (route) => !OUTSIDE.some((pattern) => pattern.test(route))
);

const BASE = `https://${CANONICAL_DOMAIN}`;

type RouteModule = {
  generateMetadata?: (props: {
    params: Promise<Record<string, string | string[]>>;
    searchParams: Promise<Record<string, string>>;
  }) => Promise<Metadata>;
};

// Loaded once, up front: the first import of a fiche route pulls its whole
// component tree through the transform, which under a loaded machine costs
// more than a single case's timeout. The cases then only render heads.
const ROUTE_MODULES = new Map<string, RouteModule>();

beforeAll(async () => {
  for (const route of ROUTES) {
    ROUTE_MODULES.set(
      route,
      await import(join(ROUTES_ROOT, route, "page.tsx"))
    );
  }
}, 120_000);

async function headOf(route: string, lang: Language) {
  const fixture = FIXTURES[route];
  const routeModule = ROUTE_MODULES.get(route);
  expect(
    typeof routeModule?.generateMetadata,
    `${route} exports no generateMetadata`
  ).toBe("function");

  return routeModule.generateMetadata({
    params: Promise.resolve({
      lang,
      ...fixture.params,
    }),
    searchParams: Promise.resolve(fixture.searchParams ?? {}),
  });
}

const isIndexed = (expectation: Expectation) =>
  expectation.surface !== "unindexed";

describe("page head — every public page", () => {
  // @req REQ-141
  it("knows every page under [lang], so a new route cannot ship without a head", () => {
    expect(ROUTES).toEqual(Object.keys(FIXTURES).sort());
  });

  // A one-language site has no other version to point at.
  // @req REQ-141
  it("declares no hreflang cluster anywhere", async () => {
    for (const route of ROUTES) {
      const head = await headOf(route, "fr");
      expect(head.alternates?.languages, route).toBeUndefined();
    }
  }, 15_000);

  for (const route of ROUTES) {
    const fixture = FIXTURES[route];
    if (!fixture) continue;
    const indexed = isIndexed(fixture.expectation);

    describe(`/[lang]/${route}`, () => {
      // @req REQ-141
      it("declares an absolute canonical under /fr", async () => {
        const head = await headOf(route, "fr");
        const canonical = String(head.alternates?.canonical);

        expect(
          canonical === `${BASE}/fr` || canonical.startsWith(`${BASE}/fr/`)
        ).toBe(true);
        expect(head.openGraph?.locale).toBe(OG_LOCALE);
      });

      // @req REQ-141
      it(indexed ? "is indexed" : "declares noindex", async () => {
        const head = await headOf(route, "fr");

        if (indexed) {
          expect(head.robots ?? undefined).toBeUndefined();
        } else {
          expect(head.robots).toEqual({ index: false, follow: true });
        }
      });
    });
  }
});

/**
 * A typed query stays a reading of the search page; an answered form has an
 * address of its own (REQ-200). The two heads are what tell a crawler which
 * is which.
 */
describe("page head — a name's address and the search reading", () => {
  // @req REQ-200
  it("gives the address its own canonical and a title naming the name", async () => {
    const head = await headOf("atlas/recherche/[name]", "fr");

    const address = `${BASE}${getNameAnswerRoute("fr", "lingala")}`;

    expect(head.alternates?.canonical).toBe(address);
    expect(head.openGraph?.url).toBe(address);
    expect(String(head.title)).toContain("Lingala");
    expect(String(head.title)).not.toContain("Recherche");
  });

  // @req REQ-200
  it("keeps the bare search page as the canonical of a ?q= reading", async () => {
    const searchPage = ROUTE_MODULES.get("atlas/recherche/(reading)");
    const head = await searchPage.generateMetadata({
      params: Promise.resolve({ lang: "fr" }),
      searchParams: Promise.resolve({ q: "lingala" }),
    });

    expect(head.alternates?.canonical).toBe(
      `${BASE}${getLocalizedRoute("fr", "search")}`
    );
  });
});
