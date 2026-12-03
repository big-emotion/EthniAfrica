import { describe, expect, it } from "vitest";

import { getModuleHref } from "@/lib/hubs/moduleHref";
import { getLocalizedRoute } from "@/lib/routing";

describe("moduleHref — where a hub module's click lands (REQ-114)", () => {
  // @req REQ-114
  it("sends a module that owns a page to its localized route", () => {
    expect(getModuleHref({ page: "peoples" }, "fr")).toBe(
      getLocalizedRoute("fr", "peoples")
    );
  });

  // A module without a page is one whose surface isn't wired to any route:
  // it must stay inert rather than become a link to nowhere.
  // @req REQ-114
  it("resolves nothing for a module that has no route at all", () => {
    expect(getModuleHref({ page: null }, "fr")).toBeNull();
  });
});
