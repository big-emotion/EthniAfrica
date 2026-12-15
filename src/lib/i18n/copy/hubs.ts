import { ACCESS_MODE_LABELS } from "@/lib/hubs/moduleRegistry";
import type { Language } from "@/types/shared";

// `blurb` opens the hub page — it says what the axis holds, in the
// register of the page it opens. `menuBlurb` opens the header panel,
// directly above the tiles of that axis, and lists what those tiles are.
// Two surfaces, so two sentences; both copied from docs/design/mockups,
// which is the reference when code and mockup disagree
// (docs/design/README.md).
//
// The panel sentence used to name the occasion instead of the contents —
// « Quand on sait ce qu'on cherche », « Quand on veut se tester » — which
// asks a reader looking straight at five unexplained tiles to work out
// for themselves what those tiles hold. It now names the modules, and
// `modulesNamedIn` keeps it honest as the registry changes.
//
// Each blurb used to open on the reader's own trajectory — « Il arrive
// avec un nom, il repart avec une page » — before naming the contents.
// It read as a figure of speech where a hub page owes a description,
// and it was the first sentence of three pages and their three meta
// descriptions. The clause is gone; what the axis actually holds, which
// was already the back half of every one of these, is now the whole of
// it. The home's cards (AccessAxes) carry the same change.
//
// What replaced it still opened on « L'axe des… », and that went too
// (2026-09-18). The reader meets this triptych as « Menu » in the
// header panel and « Trois manières d'entrer » on the About page; a third
// name for it, and the only one taken from the inside, is the same failing
// recorded just above against « le corpus » and « une entité ». The
// sentences now start on the contents, which is what was left once the
// filing word came off the front of them.
const fr = {
  atlas: {
    title: ACCESS_MODE_LABELS.atlas,
    // `title` keeps the short reader-facing label available to legacy
    // translation consumers. The band has a different job: it names the
    // page and what it leads into, so `pageTitle` remains descriptive.
    pageTitle: "Explorer les peuples d'Afrique",
    // « Le corpus » and « une entité » are the team's words for the
    // collection and for what it holds. Both name the thing from the
    // inside, and neither is glossed anywhere a reader passes through
    // (ETNI-857) — so the menu that is supposed to say where a click
    // lands was written in the vocabulary of the people who built it.
    // Ordered by the atlas's own hierarchy — famille → langue → peuple →
    // pays — then the axis that names rather than places. Both sentences once
    // listed four of six classes, each omitting a different pair, so a
    // reader met a different atlas depending on whether they read the menu
    // or the page under it.
    //
    // They now name five, not six: appellations left the menu on 7 September
    // 2026 (atlas-charter.md §3), and a sentence that promises what the row
    // below it does not offer is the same defect in the other direction.
    blurb:
      "Une page par famille de langues, par langue, par peuple, par pays et par nom.",
    menuBlurb:
      "Les pages de familles linguistiques, langues, peuples, pays et noms, plus la recherche.",
    hubEntryName: "Le hub d'exploration",
  },
  unavailableLabel: "Bientôt",
  plateLicenceLabel: "Licence",
  // « Trois chemins » until 2026-10-17: a figure of style, and the operator
  // ruled out every one in a title.
  menuLabel: "Menu",
  // Names the row of facet links under the hub entry. The facets are
  // states of one page, so the menu says so rather than listing them
  // beside the hub as if they were three more destinations — which is
  // exactly how the three directories read before they were merged.
  facetsLabel: "Ses facettes",
  moduleNames: {
    pays: "Les pays d'Afrique",
    peuples: "Les peuples d'Afrique",
    familles: "Les familles linguistiques",
    langues: "Les langues d'Afrique",
    patronymes: "Les noms d'Afrique",
    recherche: "Recherche libre",
  },
};

type HubsCopy = typeof fr;

// @req REQ-145
export const hubsCopy: Record<Language, HubsCopy> = { fr };
