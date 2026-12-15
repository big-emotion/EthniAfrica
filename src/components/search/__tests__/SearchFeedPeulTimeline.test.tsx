import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SearchFeed } from "@/components/search/SearchFeed";
import { parseNameHistory } from "@/lib/afrik/parsers/nameHistoryParser";
import { getLocalizedRoute } from "@/lib/routing";
import type { SearchResult } from "@/types/afrik-frontend";

vi.mock("next/navigation", () => ({
  usePathname: () => getLocalizedRoute("fr", "search"),
  useRouter: () => ({ push: vi.fn() }),
}));

const FULA = parseNameHistory(
  JSON.parse(
    readFileSync(
      resolve(
        process.cwd(),
        "dataset/source/afrik/peuples/FLG_ATLANTIQUE/PPL_FULA.json"
      ),
      "utf8"
    )
  ).nameHistory
).data!;

const peul: SearchResult = {
  type: "people",
  id: "PPL_FULA",
  name: "Peul",
  nameEn: "Fula",
  exactMatch: true,
  naming: {
    forms: [],
    eras: [],
    presentation: { forms: [], eras: [], disagreements: [], evidence: [] },
  },
};

function renderPeul() {
  return render(
    <SearchFeed
      query="peul"
      language="fr"
      state="exact"
      results={[peul]}
      subjects={[peul]}
      leads={[]}
      nameHistories={[{ subject: peul, nameHistory: FULA }]}
    />
  );
}

const follows = (first: Node, second: Node) =>
  Boolean(
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING
  );

describe("SearchFeed — « Histoire du nom » for « peul »", () => {
  // ETNI-2205 acceptance: the videos live on the networks only, and the
  // shorts, stories and games lenses left with the discoveries and the games.
  // @req REQ-180
  // @req REQ-198
  it("shows no video, and « Voir aussi » offers no « Shorts », « Récits » or « Jeux » lens", () => {
    const { container } = renderPeul();

    expect(container.querySelector("video, iframe")).toBeNull();
    expect(screen.queryByRole("link", { name: /vidéo/i })).toBeNull();
    expect(document.body).not.toHaveTextContent(/Une vidéo sur/);

    const seeAlso = screen.getByRole("button", { name: /^Voir aussi :/ });
    expect(seeAlso).toHaveAccessibleName("Voir aussi : Fiches 1");
    fireEvent.click(seeAlso);
    const lenses = within(screen.getByRole("navigation"))
      .getAllByRole("button")
      .map((button) => button.textContent);
    expect(lenses).toEqual(["Histoire du nom", "Tout", "Fiches1"]);
  });

  // @req REQ-198
  it("places the collapsed lens summary after the timeline introduction and before the name choices", () => {
    const { container } = renderPeul();
    const intro = container.querySelector("[data-timeline-summary]")!;
    const seeAlso = screen.getByRole("button", { name: /^Voir aussi :/ });
    const names = screen.getByRole("group", { name: "Les noms de Peul" });

    expect(follows(intro, seeAlso)).toBe(true);
    expect(follows(seeAlso, names)).toBe(true);
    expect(seeAlso).toHaveAttribute("aria-expanded", "false");
  });
});

describe("SearchFeed — the closing band follows the open name (brief 11 §1d)", () => {
  // @req REQ-198
  it("speaks of Peul with Peul open, and of Fulɓe once Fulɓe is open", () => {
    renderPeul();

    expect(document.body).toHaveTextContent(
      /Aucun récit transmis oralement n.est enregistré pour le nom Peul\./
    );

    fireEvent.click(screen.getByRole("button", { name: "Fulɓe" }));

    expect(document.body).toHaveTextContent(
      /Aucun récit transmis oralement n.est enregistré pour le nom Fulɓe\./
    );
    expect(document.body).toHaveTextContent(
      /Avant sa plus ancienne trace connue du projet, l.histoire du nom Fulɓe reste à écrire\./
    );
    expect(document.body).not.toHaveTextContent(
      /enregistré pour le nom Peul\./
    );
  });

  // @req REQ-198
  it("sets the open timeline name in italics inside the closing band", () => {
    const { container } = renderPeul();

    expect(container.querySelector("[data-name-closing] em")).toHaveTextContent(
      "Peul"
    );

    fireEvent.click(screen.getByRole("button", { name: "Fulɓe" }));

    expect(container.querySelector("[data-name-closing] em")).toHaveTextContent(
      "Fulɓe"
    );
  });

  // @req REQ-198
  it("sets an unwritten subject name in italics in the shared timeline closing", () => {
    const unwritten: SearchResult = {
      ...peul,
      id: "PPL_WOLOF",
      name: "Wolof",
      nameEn: "Wolof",
    };
    const { container } = render(
      <SearchFeed
        query="peul"
        language="fr"
        state="exact"
        results={[peul, unwritten]}
        subjects={[peul, unwritten]}
        leads={[]}
        nameHistories={[{ subject: peul, nameHistory: FULA }]}
      />
    );

    expect(
      Array.from(container.querySelectorAll("[data-name-closing] em")).some(
        (name) => name.textContent === "Wolof"
      )
    ).toBe(true);
  });

  // @req REQ-198
  it("sets the unknown searched name in italics in the standalone closing", () => {
    const { container } = render(
      <SearchFeed
        query="zzqxv"
        language="fr"
        state="unknown"
        results={[]}
        subjects={[]}
        leads={[]}
      />
    );

    expect(container.querySelector("[data-name-closing] em")).toHaveTextContent(
      "zzqxv"
    );
  });

  // @req REQ-198
  it("sets the unknown searched name in italics in the owed closing", () => {
    const { container } = render(
      <SearchFeed
        query="zzqxv"
        language="fr"
        state="unknown"
        results={[]}
        subjects={[]}
        leads={[]}
        wordAnswers={[
          {
            kind: "word",
            title: "zzqxv",
            what: { facts: {} },
            names: [],
            sources: { count: 0 },
            queries: ["zzqxv"],
          },
        ]}
      />
    );

    expect(container.querySelector("[data-name-closing] em")).toHaveTextContent(
      "zzqxv"
    );
  });

  // « Tout » unmounts the timeline: the page keeps the reader's choice, so
  // that coming back the chips and the band still name the same name.
  // @req REQ-198
  it("keeps the open name through « Tout » and back, in the chips and in the band", () => {
    renderPeul();
    fireEvent.click(screen.getByRole("button", { name: "Fulɓe" }));
    fireEvent.click(screen.getByRole("button", { name: /^Voir aussi/ }));
    fireEvent.click(screen.getByRole("button", { name: "Tout" }));
    fireEvent.click(screen.getByRole("button", { name: "Histoire du nom" }));

    expect(screen.getByRole("button", { name: "Fulɓe" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: /^Peul/ })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    expect(document.body).toHaveTextContent(
      /Aucun récit transmis oralement n.est enregistré pour le nom Fulɓe\./
    );
    expect(document.body).not.toHaveTextContent(
      /enregistré pour le nom Peul\./
    );
  });
});
