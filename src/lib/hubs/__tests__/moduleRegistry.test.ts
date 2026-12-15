import { describe, expect, it } from "vitest";

import {
  ACCENT_CYCLE,
  ACCESS_MODE_LABELS,
  ACCESS_MODES,
  ACCENT_BY_ACCESS_MODE,
  MODULE_DEFINITIONS,
  accentForModule,
  getModulesForAccessMode,
  getNavModules,
} from "@/lib/hubs/moduleRegistry";
import { getLocalizedRoute } from "@/lib/routing";

describe("moduleRegistry — access-mode → module mapping (REQ-114)", () => {
  // @req REQ-114
  it("owns the exact French label of every access mode", () => {
    expect(ACCESS_MODE_LABELS).toEqual({ atlas: "Parcourir" });
  });

  // ETNI-2205 removed the Articles and Jouer axes: only the atlas, which
  // answers « where does this name come from », is left.
  // @req REQ-114
  it("keeps the atlas as the only access mode", () => {
    expect(ACCESS_MODES).toEqual(["atlas"]);
  });

  // @req REQ-114
  it("maps every registered module to one of the access modes", () => {
    for (const def of MODULE_DEFINITIONS) {
      expect(ACCESS_MODES).toContain(def.accessMode);
    }
  });

  // @req REQ-114
  it("resolves each access mode to its module list with no orphans", () => {
    const grouped = ACCESS_MODES.flatMap((mode) =>
      getModulesForAccessMode(mode)
    );
    expect(grouped).toHaveLength(MODULE_DEFINITIONS.length);
    expect(new Set(grouped.map((m) => m.id)).size).toBe(
      MODULE_DEFINITIONS.length
    );
  });

  // A reader arrives at the atlas with a name and leaves with a fiche, so
  // every module here is a nominal entry point into the corpus.
  //
  // Pays leads. A reader arriving with a name most often arrives with a
  // country's — it is the one entity they already hold before the atlas
  // teaches them anything, and the fiche it opens lists the peoples
  // underneath it.
  // @req REQ-114
  it("gives the atlas the modules a reader reaches by name, country first", () => {
    const ids = getModulesForAccessMode("atlas").map((m) => m.id);
    expect(ids).toEqual([
      "pays",
      "peuples",
      "familles",
      "langues",
      "patronymes",
      "recherche",
    ]);
  });

  // @req REQ-114
  it("offers every atlas module in the menu", () => {
    expect(getNavModules("atlas").map((m) => m.id)).toEqual(
      getModulesForAccessMode("atlas").map((m) => m.id)
    );
  });

  /**
   * A reader meeting this row for the first time should not need to know the
   * corpus already to decode it. « L'arbre des familles » named a rendering
   * metaphor rather than a content class — familles de quoi — and drew
   * 1 visitor in the 30 days to 6 September 2026.
   */
  // @req REQ-114
  it("names each atlas entry after the content class behind it", () => {
    const names = getNavModules("atlas").map((m) => m.name);
    expect(names).toEqual([
      "Les pays d'Afrique",
      "Les peuples d'Afrique",
      "Les familles linguistiques",
      "Les langues d'Afrique",
      "Les noms d'Afrique",
      "Recherche libre",
    ]);
  });

  // ETNI-1801: the language and patronyme corpus classes ship their own
  // index pages (ETNI-1795); a reachable module with no way in is not
  // browsable, so both are wired into the same nominal-entry-point axis as
  // pays/peuples/familles.
  // @req REQ-139
  it("adds languages and patronymes as nominal entry points", () => {
    const langues = MODULE_DEFINITIONS.find((m) => m.id === "langues");
    const patronymes = MODULE_DEFINITIONS.find((m) => m.id === "patronymes");

    expect(langues).toMatchObject({
      accessMode: "atlas",
      page: "languages",
      availability: "data",
      dataSource: "afrik_languages",
      editorialReadiness: "ready",
    });
    expect(patronymes).toMatchObject({
      accessMode: "atlas",
      page: "patronymes",
      availability: "data",
      dataSource: "afrik_patronymes",
      editorialReadiness: "ready",
    });
    expect(patronymes?.unlisted).toBeUndefined();
  });

  // Doctrine and About describe the project, not the corpus: neither takes a
  // name nor answers a question about a people, so neither is filed on an
  // access mode at all. They are reached from the footer.
  // @req REQ-132
  it("keeps the project pages out of the access-mode taxonomy", () => {
    const ids = MODULE_DEFINITIONS.map((m) => m.id);

    expect(ids).not.toContain("doctrine");
    expect(ids).not.toContain("about");
  });

  // @req REQ-132
  it("still routes the project pages, module or not", () => {
    expect(getLocalizedRoute("fr", "about")).toBe("/fr/about");
    expect(getLocalizedRoute("fr", "doctrine")).toBe("/fr/doctrine");
  });

  // @req REQ-114
  it("gives every data module a dataSource and every other module none", () => {
    for (const def of MODULE_DEFINITIONS) {
      if (def.availability === "data") {
        expect(def.dataSource).toBeDefined();
      } else {
        expect(def.dataSource).toBeUndefined();
      }
    }
  });

  // A static module is a page that exists whatever the corpus holds, so
  // gating it behind a row count would hide a working route.
  // @req REQ-114
  it("routes every static module without asking the database", () => {
    const staticModules = MODULE_DEFINITIONS.filter(
      (m) => m.availability === "static"
    );
    expect(staticModules.map((m) => m.id)).toEqual(["recherche"]);
    for (const def of staticModules) {
      expect(def.page).not.toBeNull();
    }
  });

  // @req REQ-114
  it("scopes each access mode to its own categorical accent", () => {
    expect(ACCENT_BY_ACCESS_MODE).toEqual({ atlas: "afh-accent-ocre" });
  });
});

describe("moduleRegistry — the list the header may show (REQ-114)", () => {
  // The environment has no say. `unlisted` is the only reason a module may be
  // missing from the header, it is declared in the registry, and it is the
  // same on every machine.
  // @req REQ-106
  it("hides from the header only what the registry declares unlisted", () => {
    for (const mode of ACCESS_MODES) {
      const hidden = getModulesForAccessMode(mode).filter(
        (definition) => !getNavModules(mode).includes(definition)
      );

      expect(hidden.every((definition) => definition.unlisted)).toBe(true);
    }
  });
});

describe("moduleRegistry — per-module accent (atlas charter §2)", () => {
  // The mockup walks the four categorical accents across the whole registry,
  // which is what makes the atlas read ocre · teal · terre · perv in
  // docs/design/mockups/parts/nav-core.js.
  // @req REQ-114
  it("walks the four categorical accents in registry order", () => {
    const explorer = getModulesForAccessMode("atlas").slice(0, 4);

    expect(explorer.map(accentForModule)).toEqual([
      "afh-accent-ocre",
      "afh-accent-teal",
      "afh-accent-terre",
      "afh-accent-perv",
    ]);
  });

  // @req REQ-114
  it("gives every registered module one of the four categorical accents", () => {
    for (const def of MODULE_DEFINITIONS) {
      expect(ACCENT_CYCLE).toContain(accentForModule(def));
    }
  });

  // The accent is positional, so inserting, removing or reordering a module
  // repaints every module after it. Pinning the whole map makes that repaint
  // a decision rather than a side effect.
  // @req REQ-114
  // @req REQ-139
  it("pins the accent every module wears", () => {
    const expectedAccents = Object.freeze({
      pays: "afh-accent-ocre",
      peuples: "afh-accent-teal",
      familles: "afh-accent-terre",
      langues: "afh-accent-perv",
      patronymes: "afh-accent-ocre",
      recherche: "afh-accent-teal",
    } as const);

    expect(
      Object.fromEntries(
        MODULE_DEFINITIONS.map((def) => [def.id, accentForModule(def)])
      )
    ).toEqual(expectedAccents);
  });
});
