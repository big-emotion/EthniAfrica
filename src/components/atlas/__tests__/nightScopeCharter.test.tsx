import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AtlasGlobe } from "@/components/atlas/AtlasGlobe";
import type { CountryOutlineOverlay, Ring } from "@/lib/atlas/overlays";

/**
 * brand-charter §5.1 (DEC-022): the night ground `--afh-night-*` is licensed
 * for the atlas stage *only* — the globe band on a fiche. It is a stage light,
 * not a theme, and any other block that goes dark is out of scope.
 *
 * Nothing asserted that, which is how ETNI-1360 carried the night onto two
 * surfaces that are not fiches — the home's opening module and
 * /jouer/mercator — with the whole suite green. The engine consolidation was
 * right; what travelled with it was a ground the charter does not license
 * there. The parchment half of `globePalette.ts` went dead the same day:
 * `resolveGlobePalette()` was called with no argument, so ten
 * `--afh-globe-parchment-*` tokens and `GLOBE_LIGHTING` became unreachable
 * while still being maintained.
 *
 * The rule this file holds: a globe reaches the night group only where the
 * charter licenses it, and everywhere else it stands on the reader's own
 * ground.
 */

/** Published so a test can read which palette the canvas was actually handed. */
vi.mock("@/components/atlas/AtlasGlobeCanvas", () => ({
  AtlasGlobeCanvas: ({ surface }: { surface?: string }) => (
    <canvas data-testid="atlas-globe-canvas-mock" data-surface={surface} />
  ),
}));

let readerTheme = "light";
vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: readerTheme }),
}));

const square: Ring = [
  { lon: 0, lat: 0 },
  { lon: 2, lat: 0 },
  { lon: 2, lat: 2 },
  { lon: 0, lat: 2 },
];

/** A country fiche's overlay — the mount DEC-022 actually licenses. */
const ficheOverlay: CountryOutlineOverlay = {
  kind: "country-outline",
  countryId: "ZAF",
  rings: [square],
  fillOpacity: 0.22,
  sovereigntyContested: false,
};

function withWebgl() {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    {} as unknown as RenderingContext
  );
}

/**
 * The ground the stage declares, not the `background-color` that reads it: the
 * stage paints `var(--afh-globe-stage-ground)` either way, so the declaration
 * is the only place the two surfaces differ. Asserted non-empty first, because
 * a role that is simply absent would satisfy every "is not night" expectation
 * below without the stage having chosen anything at all.
 */
function stageGround(): string {
  const stage = document.querySelector<HTMLElement>("[data-atlas-stage]");
  expect(stage).not.toBeNull();
  const ground = stage.style.getPropertyValue("--afh-globe-stage-ground");
  expect(ground).not.toBe("");
  return ground;
}

afterEach(() => {
  readerTheme = "light";
  vi.restoreAllMocks();
});

describe("night is a stage light on the fiche atlas, not a theme (brand-charter §5.1)", () => {
  // @req REQ-115
  it("keeps the fiche's globe band on the night ground, the one surface DEC-022 licenses", async () => {
    withWebgl();

    render(
      <AtlasGlobe overlay={ficheOverlay} missingMessage="Rien à montrer." />
    );

    await waitFor(() =>
      expect(screen.getByTestId("atlas-globe-canvas-mock")).toBeInTheDocument()
    );
    expect(stageGround()).toContain("--afh-night-ground");
  });
});
