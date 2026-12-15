import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NameAddressProvider } from "@/components/search/NameAddressProvider";
import { SearchFeed } from "@/components/search/SearchFeed";
import { getLocalizedRoute, getNameAnswerRoute } from "@/lib/routing";
import type { NameAnswer } from "@/lib/search/nameAnswer";
import type { SearchResult } from "@/types/afrik-frontend";

const emptyNaming: SearchResult["naming"] = {
  forms: [],
  eras: [],
  presentation: { forms: [], eras: [], disagreements: [], evidence: [] },
};

function subject(
  type: SearchResult["type"],
  id: string,
  name: string
): SearchResult {
  return { type, id, name, exactMatch: true, naming: emptyNaming };
}

function renderFeed(
  query: string,
  subjects: SearchResult[],
  nameAnswers: NameAnswer[] = []
) {
  return render(
    <SearchFeed
      query={query}
      language="fr"
      state="exact"
      results={subjects}
      subjects={subjects}
      leads={[]}
      nameAnswers={nameAnswers}
    />
  );
}

// @req REQ-178
describe("the searched term is the page subject", () => {
  const aka = subject("people", "PPL_AKA", "Aka");
  const twa = subject("people", "PPL_TWA", "Twa");
  const collective = subject(
    "people",
    "PPL_PYGMEES_AUTOCHTONES",
    "Pygmées autochtones"
  );

  // The heading came from subjects[0], so a rerank turned « Pygmée » into « Aka ».
  // @req REQ-178
  it.each([
    [aka, twa, collective],
    [collective, twa, aka],
    [twa, aka, collective],
  ])("keeps « Pygmée » as the only h1 whatever ranks first", (...ranked) => {
    renderFeed("Pygmée", ranked);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Pygmée"
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });
});

// @req REQ-178
describe("two subjects answering one name", () => {
  const people = subject("people", "PPL_BAMBARA", "Bambara");
  const language = subject("language", "bam", "Bambara");
  const answers: NameAnswer[] = [
    {
      term: "Bambara",
      subjects: [{ type: "people", id: "PPL_BAMBARA" }],
      paragraphs: ["Le peuple."],
      sources: [],
    },
    {
      term: "Bambara",
      subjects: [{ type: "language", id: "bam" }],
      paragraphs: ["La langue."],
      sources: [],
    },
  ];

  // @req REQ-178
  it("gives the people and the language each an answer and a fiche link", () => {
    const { container } = renderFeed("Bambara", [people, language], answers);

    const entries = container.querySelectorAll("[data-answer-subject]");
    expect(entries).toHaveLength(2);
    const hrefs = Array.from(entries, (entry) =>
      within(entry as HTMLElement)
        .getByRole("link", { name: /fiche/i })
        .getAttribute("href")
    );
    expect(hrefs[0]).toContain("PPL_BAMBARA");
    expect(hrefs[1]).toContain("bam");
    expect(screen.getByText("Le peuple.")).toBeVisible();
    expect(screen.getByText("La langue.")).toBeVisible();
  });
});

// @req REQ-125
describe("a misspelling of a reviewed term", () => {
  // @req REQ-125
  it("offers the reviewed term as a choice instead of confessing ignorance", () => {
    render(
      <SearchFeed
        query="pigmée"
        language="fr"
        state="typo"
        results={[]}
        subjects={[]}
        leads={[]}
        nameSuggestions={["Pygmée"]}
      />
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "pigmée"
    );
    expect(screen.getByText("Cherchiez-vous… ?")).toBeVisible();
    expect(screen.getByRole("link", { name: /Pygmée/ })).toHaveAttribute(
      "href",
      `${getLocalizedRoute("fr", "search")}?${new URLSearchParams({ q: "Pygmée" })}`
    );
    expect(screen.queryByText(/ne connaissons pas/i)).toBeNull();
  });
});

// @req REQ-178
describe("a known name with no reviewed answer", () => {
  // @req REQ-178
  it("still opens onto its fiche, without claiming the origin is unknown", () => {
    const { container } = renderFeed("Lingala", [
      subject("people", "PPL_LINGALA", "Lingala"),
    ]);

    const opening = container.querySelector('[data-feed-block="verdict"]');
    expect(
      within(opening as HTMLElement).getByRole("link", { name: /fiche/i })
    ).toHaveAttribute("href", expect.stringContaining("PPL_LINGALA"));
    expect(screen.queryByText(/ne connaissons pas/i)).toBeNull();
  });
});

// @req REQ-125
describe("a query no name answers to", () => {
  const leads = [
    { type: "people" as const, id: "PPL_AKA", name: "Aka", similarity: 0.6 },
    { type: "people" as const, id: "PPL_TWA", name: "Twa", similarity: 0.5 },
  ];

  function renderTypo() {
    return render(
      <SearchFeed
        query="pigmée"
        language="fr"
        state="typo"
        results={[]}
        subjects={[]}
        leads={leads}
      />
    );
  }

  // The title came from leads[0], so « pigmée » read as a page about « Aka ».
  // @req REQ-125
  it("keeps what the reader typed as the title, never a suggestion", () => {
    renderTypo();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "pigmée"
    );
    expect(screen.getByText("Cherchiez-vous… ?")).toBeVisible();
  });

  // @req REQ-125
  it("offers each nearest name as an explicit new search, corrected by nobody", () => {
    renderTypo();

    const choices = screen.getByTestId("appellations-list");
    const hrefs = within(choices)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual([
      `${getLocalizedRoute("fr", "search")}?q=Aka`,
      `${getLocalizedRoute("fr", "search")}?q=Twa`,
    ]);
    expect(screen.queryByText("votre recherche")).toBeNull();
  });

  // A suggested name that has an address is offered at that address.
  // @req REQ-200
  it("offers a nearest name that has an address at that address", () => {
    render(
      <NameAddressProvider spellings={["Aka"]}>
        <SearchFeed
          query="pigmée"
          language="fr"
          state="typo"
          results={[]}
          subjects={[]}
          leads={leads}
        />
      </NameAddressProvider>
    );

    const hrefs = within(screen.getByTestId("appellations-list"))
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual([
      getNameAnswerRoute("fr", "Aka"),
      `${getLocalizedRoute("fr", "search")}?q=Twa`,
    ]);
  });
});

// @req REQ-180
describe("empty structured fields are not declared silences", () => {
  // Every subject without structured dates was told « Aucune attestation
  // datée », including names whose fiche dates them: an empty field describes
  // what we projected, not what is known.
  // @req REQ-180
  it("never derives a knowledge gap from a missing date field", () => {
    renderFeed("Lingala", [subject("people", "PPL_LINGALA", "Lingala")]);

    expect(screen.queryByText(/attestation datée/i)).toBeNull();
  });
});
