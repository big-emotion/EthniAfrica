import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AtlasGlobe } from "@/components/atlas/AtlasGlobe";
import type { CountryOutlineOverlay, Ring } from "@/lib/atlas/overlays";
import { buildCountryPickerTargets } from "@/lib/atlas/targets";

// Paint, and the only thing on the stage that needs a GPU. Mocked so the
// contract below is read off the DOM the reader operates rather than off a
// driver the test runner does not have.
vi.mock("@/components/atlas/AtlasGlobeCanvas", () => ({
  AtlasGlobeCanvas: () => <canvas data-testid="atlas-globe-canvas-mock" />,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * A mark that is only seen is a mark half the readers never find. The legend
 * is the one sentence the stage always shows, so it is where the offer is
 * stated — and it is stated only where marks exist.
 */
describe("atlas marks — the stage says a point opens (charter §1)", () => {
  const square: Ring = [
    { lon: 0, lat: 0 },
    { lon: 2, lat: 0 },
    { lon: 2, lat: 2 },
    { lon: 0, lat: 2 },
  ];

  const countryOverlay: CountryOutlineOverlay = {
    kind: "country-outline",
    countryId: "ZAF",
    rings: [square],
    fillOpacity: 0.22,
    sovereigntyContested: false,
  };

  // A country fiche as it ships: one outline traced, its countries offered in
  // the list, and nothing marked on the stage at all. Promising a point there
  // sends the reader hunting for a target the scene never drew.
  // @req REQ-117
  it("promises no point on a scene that marks none", () => {
    const { container } = render(
      <AtlasGlobe
        overlay={countryOverlay}
        targetPicker="list"
        pickerTargets={buildCountryPickerTargets(["ZAF", "NGA"], {
          ZAF: 12,
          NGA: 8,
        })}
        missingMessage="absent"
      />
    );

    expect(container.querySelector("[data-atlas-choice]")).toBeNull();
    expect(container.querySelector("[data-atlas-target]")).toBeNull();

    const legend = container.querySelector("[data-atlas-legend]");
    expect(legend).toHaveTextContent("Glissez pour déplacer");
    expect(legend).not.toHaveTextContent("point");
  });
});
