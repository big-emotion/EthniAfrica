import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LensesBlock } from "@/components/search/feed/LensesBlock";

describe("LensesBlock", () => {
  // @req REQ-180
  it("keeps every filter reachable in a horizontal pressed-button rail", () => {
    const onChange = vi.fn();
    const { container } = render(
      <LensesBlock
        language="fr"
        active="fiches"
        onChange={onChange}
        lenses={[
          { id: "timeline", label: "Histoire du nom" },
          { id: "all", label: "Tout" },
          { id: "fiches", label: "Fiches", count: 5 },
        ]}
      />
    );

    const navigation = screen.getByRole("navigation", {
      name: "Filtrer ce fil de résultats",
    });
    expect(navigation).toHaveAttribute("data-feed-block", "lenses");
    expect(navigation).toHaveAttribute("data-feed-zone", "first");
    expect(navigation).toHaveClass("search-feed-pill-group");
    expect(navigation).toHaveClass(
      "overflow-x-auto",
      "flex-nowrap",
      "snap-x",
      "snap-mandatory",
      "scroll-px-afh-lg",
      "[scrollbar-width:none]",
      "[&::-webkit-scrollbar]:hidden"
    );
    expect(navigation).not.toHaveClass("overflow-hidden", "flex-wrap");
    // The row starts on the content column's edge, not on a centred box.
    expect(navigation.className).not.toMatch(/min-\[1200px\]:mx-auto/);

    const active = screen.getByRole("button", { name: "Fiches 5" });
    expect(active).toHaveAttribute("aria-pressed", "true");
    for (const button of screen.getAllByRole("button")) {
      expect(button).toHaveClass(
        "min-h-11",
        "shrink-0",
        "snap-start",
        "text-[length:var(--search-feed-text-pill)]"
      );
    }

    fireEvent.click(screen.getByRole("button", { name: "Tout" }));
    expect(onChange).toHaveBeenCalledWith("all");
    expect(container.innerHTML).not.toMatch(/(?:md:|lg:|xl:)/);
  });

  // The reviewed board wants 4px between a label and its count that the
  // non-reviewed `gap-afh-xs` class does not apply here; a no-break space
  // once bought that spacing by entering the button's accessible name
  // instead (docs/plans/search-result-feed-completion.md §4).
  // @req REQ-180
  it("spaces a reviewed lens's label from its count without a no-break space in the name", () => {
    render(
      <LensesBlock
        language="fr"
        reviewed
        active="fiches"
        onChange={() => {}}
        lenses={[{ id: "fiches", label: "Fiches", count: 4 }]}
      />
    );

    const button = screen.getByRole("button", { name: "Fiches 4" });
    expect(button).toHaveAccessibleName("Fiches 4");
    expect(button.textContent).not.toContain(" ");
  });
});
