import { describe, expect, it } from "vitest";

import { MODULE_DEFINITIONS } from "@/lib/hubs/moduleRegistry";
import { isModulePublished } from "@/lib/hubs/moduleOffer";

/**
 * Whether a module's own page may be served, asked by id the way a route
 * asks it. A module the hub would mark **Bientôt** must serve nothing, so the
 * route and the menu read the same declaration.
 */
describe("module publication", () => {
  // @req REQ-114
  it("serves a module its editor declared ready", () => {
    expect(isModulePublished("pays")).toBe(true);
  });

  // An unknown id is a caller naming a module that no longer exists — the
  // dossiers and games ETNI-2205 removed among them. Serving its page would
  // mean serving a route the registry cannot describe.
  // @req REQ-114
  it("withholds a module the registry does not declare", () => {
    expect(isModulePublished("anecdotes")).toBe(false);
    expect(isModulePublished("dossier-that-never-shipped")).toBe(false);
  });

  // A readiness flip is cheap enough to make by accident, and nothing on the
  // atlas was ever asked to be withdrawn.
  // @req REQ-114
  it("leaves every atlas module published", () => {
    const withheld = MODULE_DEFINITIONS.filter(
      (module) => !isModulePublished(module.id)
    );

    expect(withheld).toEqual([]);
  });
});
