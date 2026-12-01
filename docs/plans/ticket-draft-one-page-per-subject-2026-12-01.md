---
type: Story
project: ETNI
parent_epic: ""
assignee: ""
labels: [one-page-per-subject, audience-audit]
---

# Give each people subject one reading page, at its fiche address, built like the result page

Draft written 2026-12-01. Not filed yet: the Atlassian connection used for this
session does not reach the ETNI project. Paste it into Jira as is.

## User story

As a reader who arrives from Google on a people's page, or who searches a
people's name,
I want one page that tells me first where the name comes from, and keeps the
rest of what the atlas knows within reach,
so that I get the answer at once and never have to choose between two pages
that tell the same story.

## Business value

Page value audit, 90 days (2026-09-02 → 2026-12-01, consented sessions only,
a floor; [`../audience/pages-value-audit-2026-12-01.md`](../audience/pages-value-audit-2026-12-01.md)):

- People fiches are 36% of all entries and 60% of Google arrivals. Name
  fiches add 20–25% of search and AI arrivals.
- Each name has two indexable pages (`/fr/atlas/recherche/<nom>` and the
  fiche), each with a self canonical. The doctrine is told on the result page,
  but readers land on the fiche.
- 88% of fiche readers see the top quarter of the page, 28% reach the end,
  and 6.7% follow a related link. The people fiche is about three times longer
  than the result page.

## Scope

### In

- **The people page** `/fr/atlas/peuples/[slug]` (`src/app/[lang]/atlas/peuples/[slug]/page.tsx`)
  is rebuilt to the approved boards `one-page-fulbe-430`, `-768` and `-1440`
  ([brief 22](../design/mockups/briefs/22-one-page-per-subject.md); files in
  `docs/design/mockups/site/`). From top to bottom: search field, breadcrumb,
  the result page's name block (reuse `src/components/search/timeline/NameTimeline.tsx`
  and what `RecherchePageContent` renders for one subject), « En bref » (where,
  language, family names), « Les sources du nom … » (the brief 15 sources
  list), « Plus sur ce peuple » (the remaining fiche chapters, closed by
  default), « Ce que nous ne savons pas encore » and the correction band,
  « Poursuivre avec un autre nom », and « Toutes les sources de la page »
  (folded).
- **Arrival by search.** When the reader comes from a search (`?q=` or the
  search component) for one of the subject's forms, the same page puts the
  searched form first and leads to the self-name, exactly as `search-peul`
  does today (doctrine §1.1). With no searched form, the self-name comes
  first.
- **Name address handover.** `/fr/atlas/recherche/<nom>` for a name that
  answers to exactly one people subject returns a 308 to that subject's page,
  carrying the searched form. The states with several subjects, related-only
  results, a misspelling, a recorded spelling and an unknown name stay on
  `/fr/atlas/recherche/<nom>` unchanged. `src/lib/search/nameSubject.ts`
  decides « exactly one subject ».
- **What goes away from the people page:** the hero band of figures and chips,
  the « Voir aussi » lens row, and the link « Voir la fiche complète ». Nothing
  is removed from the corpus or from the API.
- New reader-facing copy (« En bref », « Plus sur ce peuple », the sentence
  under it, chapter summaries) goes in `src/lib/i18n/copy/` (`check:copy-literals`).
  Check it with `npm run check:editorial`.
- Instrument the folded chapters with an event such as
  `fiche:chapter_open` and `chapter`, added to the `trackEvent` union in
  `src/lib/analytics/trackEvent.ts`. Section-level reading is not measured
  today.

### Out

- The name fiche (`PAT_*`), the country, language and family pages, and the
  place pages. Each gets its own ticket and board once this one has shipped
  and been measured.
- Deleting the side sections (discoveries, dossiers, games…). This is a
  separate ticket: [`ticket-draft-remove-side-sections-2026-12-01.md`](ticket-draft-remove-side-sections-2026-12-01.md).
  The header axes on the boards assume that ticket. If this one ships first,
  keep the header as it is.
- Any change to the result page's own states.
- Block comments (ETNI-2197), which will attach to the single template
  afterwards.

## Acceptance criteria (Given-When-Then)

```
Given a reader opens /fr/atlas/peuples/PPL_FULA with no search
When the page renders at 430 px
Then the first heading is « Fulɓe », the name chips show « Fulɓe » pressed, and the search field is visible above the breadcrumb
```

```
Given a reader searches « peul »
When the search resolves to the single subject PPL_FULA
Then the reader lands on /fr/atlas/peuples/PPL_FULA with « Peul » first, leading to « Fulɓe »
```

```
Given a reader opens /fr/atlas/recherche/peul
When the name answers to exactly one people subject
Then the response is a 308 to that subject's page, carrying the searched form
```

```
Given a reader opens /fr/atlas/recherche/bassa (several subjects)
When the page renders
Then it shows the current several-subjects state, unchanged
```

```
Given the people page
When it renders
Then « Où vit ce peuple », « Histoire », « Culture et société », « Peuples liés » and the full name list are inside « Plus sur ce peuple », closed by default, and opening one fires fiche:chapter_open with its chapter
```

```
Given the people page and the approved boards
When both are rendered at 430, 768 and 1440 px
Then they match, and the PR carries the side-by-side comparison
```

## Confluence impact (load-bearing)

Read the result-page and people-fiche REQs on Confluence before starting.
The ones below are expected; confirm them there.

<!-- prettier-ignore -->
• REQ-200 — EDIT statement (name addresses): a name with exactly one subject hands over to the subject's page with a 308. The other states keep the address.
• DEC — NEW
  Context: the page value audit of 2026-12-01 found two indexable pages per subject; search engines send readers to the fiche.
  Decision: one reading page per subject, at the fiche URL, built like the result page; the search engine and `/fr/atlas/recherche/<nom>` stay for names with several subjects, misspellings and unknown names.
  Alternatives: keep the result page URL and redirect the fiches to it (moves 80% of search landings to new URLs).
  Tradeoffs: the result page's single-subject state moves to the fiche address; old shared links to `/fr/atlas/recherche/<nom>` follow a 308.
  Requirements satisfied: REQ-200

## Dependencies

- Approved boards: brief 22. They are recorded in the repository. The public
  site canvas still needs the three boards copied from the proposal canvas
  <https://claude.ai/artifact/CSLb2s36NWBZEjJRvaYjbJ>.
- The procedure is `docs/design/mockup-first-workflow.md`, steps 4 and 5.

## Assumptions / open questions

- Assumed: « Plus sur ce peuple » keeps every chapter of the people model
  (`public/modele-peuple.json`) and only changes how they are shown. No
  section of the model is dropped or renamed.
- Open: measure for one month with `fiche:chapter_open`. A chapter nobody
  opens can then be removed from the page in a later ticket.
