import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { ACCESS_MODES } from "@/lib/hubs/moduleRegistry";
import { AXIS_HUB_PAGE } from "@/lib/hubs/axisRoutes";
import { getLocalizedRoute } from "@/lib/routing";
import { routePageFile } from "@/test/routePageFile";

const fromRoot = (relativePath: string) => resolve(process.cwd(), relativePath);

/**
 * The route folder each axis's hub is served from.
 *
 * The French segment, because `[lang]` holds the French route tree.
 */
const HUB_ROUTE_DIR: Record<string, string> = Object.fromEntries(
  ACCESS_MODES.map((axis) => [
    axis,
    getLocalizedRoute("fr", AXIS_HUB_PAGE[axis]).slice("/fr/".length),
  ])
);

/**
 * Kept as a route-level file rather than folded into a component's contract
 * because what went wrong once was a *page*: the hubs were reachable, indexed
 * and linked while being unreadable. A component test cannot see that.
 */
describe("the axis hubs", () => {
  // @req REQ-114
  it("serves a page at every axis hub route", () => {
    for (const axis of ACCESS_MODES) {
      expect(routePageFile(HUB_ROUTE_DIR[axis]), axis).not.toBeNull();
    }
  });

  // @req REQ-114
  it("leaves the routes nested under the axis untouched", () => {
    expect(existsSync(fromRoot("src/app/[lang]/atlas/peuples/page.tsx"))).toBe(
      true
    );
  });

  // @req REQ-114
  it("serves the approved names hub at the Atlas route", () => {
    const source = readFileSync(
      fromRoot("src/app/[lang]/atlas/(hub)/page.tsx"),
      "utf8"
    );
    expect(source).toContain("@/components/atlas/AtlasNamesHub");
  });
});
