import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }));

import { proxy } from "@/proxy";

/**
 * The side sections removed by ETNI-2205 (discoveries, articles, games,
 * comparisons, the appellation index, wallpapers) were indexed and shared on
 * the networks. Each old address answers one 308: to the result page of the
 * name a piece was about when there is one, to the home page otherwise.
 *
 * Driven through the real proxy, because the property that matters is the
 * composition: an address an older table already relocated into one of these
 * sections must still land in a single hop.
 */
const redirectOf = async (address: string) => {
  const response = await proxy(new NextRequest(`http://localhost${address}`));
  return {
    status: response.status,
    location: response.headers.get("location")?.replace("http://localhost", ""),
  };
};

describe("a retired story lands on the result page of its name", () => {
  // @req REQ-091
  it("sends a discovery to the name it explained", async () => {
    expect(await redirectOf("/fr/decouvertes/origine-du-nom-mande")).toEqual({
      status: 308,
      location: "/fr/atlas/recherche/mand%C3%A9",
    });
  });

  // @req REQ-091
  it("sends an article, published under the dossiers, to its name", async () => {
    expect(
      await redirectOf("/fr/dossiers/lingala-invente-par-les-belges")
    ).toEqual({ status: 308, location: "/fr/atlas/recherche/lingala" });
  });

  // @req REQ-091
  it("keeps the campaign tagging a shared link carried", async () => {
    expect(
      await redirectOf(
        "/fr/decouvertes/fulbe-personne-appele-comme-ca?utm_source=instagram"
      )
    ).toEqual({
      status: 308,
      location: "/fr/atlas/recherche/peul?utm_source=instagram",
    });
  });

  // @req REQ-091
  it("sends a story with no answered name to the home page", async () => {
    for (const address of [
      "/fr/decouvertes/daloa-zokou-gbeuly",
      "/fr/dossiers/garvey-arbre-sans-racines",
      "/fr/decouvertes/un-slug-jamais-publie",
      "/fr/dossiers/constructor",
    ]) {
      expect(await redirectOf(address), address).toEqual({
        status: 308,
        location: "/fr",
      });
    }
  });
});

describe("every other retired address lands on the home page", () => {
  // @req REQ-091
  it("covers the feeds and the dossier pages", async () => {
    for (const address of [
      "/fr/decouvertes",
      "/fr/decouvertes/",
      "/fr/dossiers",
      "/fr/dossiers/proverbes",
      "/fr/dossiers/nommer/le-peuple",
      "/fr/dossiers/themes/pouvoirs",
      "/fr/dossiers/regards/colonisation-et-resistances",
    ]) {
      expect(await redirectOf(address), address).toEqual({
        status: 308,
        location: "/fr",
      });
    }
  });

  // @req REQ-091
  it("covers the games", async () => {
    for (const address of [
      "/fr/jeux",
      "/fr/jeux/mercator",
      "/fr/jeux/quiz",
      "/fr/jeux/quiz/score?score=7",
    ]) {
      expect((await redirectOf(address)).location, address).toMatch(
        /^\/fr(\?|$)/
      );
      expect((await redirectOf(address)).status, address).toBe(308);
    }
  });

  // @req REQ-091
  it("covers the comparisons", async () => {
    for (const address of ["/fr/comparer", "/fr/comparer/peoples/A/B"]) {
      expect(await redirectOf(address), address).toEqual({
        status: 308,
        location: "/fr",
      });
    }
  });

  // @req REQ-091
  it("covers the appellation index and the wallpapers", async () => {
    for (const address of [
      "/fr/atlas/appellations",
      "/fr/atlas/appellations/PPL_FULA",
      "/fr/fonds-decran",
    ]) {
      expect(await redirectOf(address), address).toEqual({
        status: 308,
        location: "/fr",
      });
    }
  });
});

describe("older addresses into the retired sections still take one hop", () => {
  // @req REQ-091
  it("composes with the relocation, rename and English tables", async () => {
    for (const [address, target] of [
      ["/fr/quiz", "/fr"],
      ["/fr/jouer/mercator", "/fr"],
      ["/fr/comprendre/noms", "/fr"],
      ["/fr/noms", "/fr"],
      [
        "/en/discoveries/origin-of-the-name-mande",
        "/fr/atlas/recherche/mand%C3%A9",
      ],
      ["/en/games", "/fr"],
    ] as const) {
      expect(await redirectOf(address), address).toEqual({
        status: 308,
        location: target,
      });
    }
  });

  // @req REQ-091
  it("leaves the doctrine, which only passed through the dossiers, alone", async () => {
    expect(await redirectOf("/fr/comprendre/doctrine")).toEqual({
      status: 308,
      location: "/fr/doctrine",
    });
  });
});
