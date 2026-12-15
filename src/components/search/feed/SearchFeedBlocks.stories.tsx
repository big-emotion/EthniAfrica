import { useState } from "react";
import type { Decorator, Meta, StoryObj } from "@storybook/react";

import { AppellationsBlock } from "@/components/search/feed/AppellationsBlock";
import { FichesBlock } from "@/components/search/feed/FichesBlock";
import { FurtherBlock } from "@/components/search/feed/FurtherBlock";
import { LensesBlock } from "@/components/search/feed/LensesBlock";
import { OwedBlock } from "@/components/search/feed/OwedBlock";
import { SearchFeedSectionHeading } from "@/components/search/feed/SearchFeedSectionHeading";
import { VerdictBlock } from "@/components/search/feed/VerdictBlock";
import {
  FEED_CASES,
  type FeedCaseId,
} from "@/lib/search/__fixtures__/feedCases";
import type { FeedLensId } from "@/lib/search/searchLenses";
import { cn } from "@/lib/utils";

/**
 * One story per block of the reviewed search feed, each with the props the
 * production page hands it, taken from the same board fixtures the pixel
 * harness measures (`SearchFeed.stories.tsx` shows them assembled). Every
 * block is `reviewed` where the component has that switch, so what renders
 * here is the approved board rendering rather than the pre-review one.
 *
 * `…Desktop` stories pin the viewport wide enough for the feed's `1200px`
 * breakpoint; `…Night` stories rebind the semantic tokens the way the site's
 * night theme does.
 */

function fixture(id: FeedCaseId) {
  const value = FEED_CASES.find((candidate) => candidate.id === id);
  if (!value) throw new Error(`Missing fixture ${id}`);
  return value;
}

const mande = fixture("mande");
const peul = fixture("peul");
const introuvable = fixture("introuvable");
const inconnu = fixture("inconnu");

const mandePresentation = mande.board.presentation;

const contributionTarget = {
  type: "languageFamily",
  id: "FLG_MANDE",
  name: "Mandé",
  fieldPath: "naming",
  fieldLabel: "Les noms",
};

// Same wrapper classes as `SearchFeedFrame`'s inner shell, so a block sits on
// the page ground with the page's accent and gutters. `dark` goes on that same
// element: `.afh-accent-ocre.dark` is the selector the night accent is defined
// under, and no other story in the repo switches theme to copy from.
const frame: Decorator = (Story, { parameters }) => (
  <div
    className={cn(
      "afh-shell afh-accent-ocre min-w-0 bg-afh-bg py-afh-2xl",
      parameters.night && "dark"
    )}
  >
    <Story />
  </div>
);

const meta = {
  title: "Search/Feed blocks",
  tags: ["autodocs"],
  decorators: [frame],
  parameters: {
    layout: "fullscreen",
    viewport: {
      // The feed's desktop layout starts at 1200 px, which none of the fiche
      // viewports (430 / 720 / 800) reach.
      viewports: {
        feedDesktop1280: {
          name: "Feed — desktop 1280 px",
          styles: { width: "1280px", height: "900px" },
        },
      },
      defaultViewport: "ficheMobile430",
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

const atDesktop = (story: Story): Story => ({
  ...story,
  parameters: {
    ...story.parameters,
    viewport: { defaultViewport: "feedDesktop1280" },
  },
});

const atNight = (story: Story): Story => ({
  ...story,
  parameters: { ...story.parameters, night: true },
});

/** Mandé — the searched form is not the one the peoples use. */
// @req REQ-180
export const Verdict: Story = {
  render: () => (
    <VerdictBlock
      {...mandePresentation.answer}
      name={mandePresentation.answer.name}
    />
  ),
};

// @req REQ-180
export const VerdictDesktop: Story = atDesktop(Verdict);

// @req REQ-180
export const VerdictNight: Story = atNight(Verdict);

/** Unknown name — the verdict without its tinted panel. */
// @req REQ-180
export const VerdictPlain: Story = {
  render: () => (
    <VerdictBlock
      {...inconnu.board.presentation.answer}
      name={inconnu.board.presentation.answer.name}
    />
  ),
};

/** The lenses stay reachable on a narrow screen by scrolling sideways. */
function LensesDemo() {
  const [active, setActive] = useState<FeedLensId>("all");
  return (
    <LensesBlock
      reviewed
      active={active}
      onChange={setActive}
      lenses={[
        { id: "timeline", label: "Histoire du nom" },
        { id: "all", label: "Tout" },
        { id: "fiches", label: "Fiches", count: 4 },
      ]}
    />
  );
}

// @req REQ-180
export const Lenses: Story = { render: () => <LensesDemo /> };

// @req REQ-180
export const LensesNight: Story = atNight(Lenses);

// @req REQ-180
export const Appellations: Story = {
  render: () => (
    <AppellationsBlock reviewed {...mandePresentation.appellations} />
  ),
};

// @req REQ-180
export const AppellationsDesktop: Story = atDesktop(Appellations);

// @req REQ-180
export const AppellationsNight: Story = atNight(Appellations);

/** Peul — a self-given form and a form recorded as problematic, side by side. */
// @req REQ-180
export const AppellationsMarked: Story = {
  render: () => (
    <AppellationsBlock reviewed {...peul.board.presentation.appellations} />
  ),
};

// @req REQ-180
export const Fiches: Story = {
  render: () => <FichesBlock reviewed {...mandePresentation.fiches} />,
};

// @req REQ-180
export const FichesDesktop: Story = atDesktop(Fiches);

// @req REQ-180
export const FichesNight: Story = atNight(Fiches);

/** A name shared by several peoples: one card, one link per record. */
// @req REQ-180
export const FichesGrouped: Story = {
  render: () => (
    <FichesBlock
      reviewed
      items={[
        {
          kind: "Peuple",
          name: "Bassa",
          meta: "Trois peuples, trois familles linguistiques",
          links: [
            { name: "Bassa du Cameroun", href: "#peuple-bassa-cameroun" },
            { name: "Bassa du Libéria", href: "#peuple-bassa-liberia" },
            { name: "Bassa du Nigeria", href: "#peuple-bassa-nigeria" },
          ],
        },
      ]}
    />
  ),
};

/**
 * The « Fiches » lens (brief 12, board search-state-fiches): the fiches on the
 * searched name, then the ones around it, each card with its fiche's own line
 * or none.
 */
// @req REQ-180
export const FichesLens: Story = {
  render: () => (
    <FichesBlock
      lens="grouped"
      items={[
        {
          kind: "Peuple",
          name: "Fulbe (Peul / Fulani)",
          meta: "2 fiches",
          onName: true,
          links: [
            { name: "Peul", href: "#peuple-peul" },
            {
              name: "Fulbe du Massina (Peuls du Massina / Macina)",
              href: "#peuple-fulbe-massina",
            },
          ],
        },
        {
          kind: "Nom",
          name: "Bello",
          meta: "Un nom personnel musulman des Haoussa, qu'une étude dit venu du peul.",
          href: "#nom-bello",
        },
        { kind: "Nom", name: "Abdi", href: "#nom-abdi" },
      ]}
    />
  ),
};

// @req REQ-180
export const FichesLensDesktop: Story = atDesktop(FichesLens);

// @req REQ-180
export const FichesLensNight: Story = atNight(FichesLens);

// @req REQ-180
export const Owed: Story = {
  render: () => (
    <OwedBlock
      reviewed
      {...mandePresentation.owed}
      contributionTarget={contributionTarget}
    />
  ),
};

// @req REQ-180
export const OwedDesktop: Story = atDesktop(Owed);

// @req REQ-180
export const OwedNight: Story = atNight(Owed);

// @req REQ-180
export const Further: Story = {
  render: () => (
    <FurtherBlock
      links={introuvable.board.presentation.further.links.map(
        ({ label, href }) => ({ label, href })
      )}
    />
  ),
};

// @req REQ-180
export const FurtherNight: Story = atNight(Further);

// @req REQ-180
export const SectionHeading: Story = {
  render: () => (
    <SearchFeedSectionHeading
      title="Les fiches trouvées"
      action={<a href="#fiches">Fiches →</a>}
    />
  ),
};

// @req REQ-180
export const SectionHeadingNight: Story = atNight(SectionHeading);
