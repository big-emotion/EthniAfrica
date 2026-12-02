# Result page audit — 2026-12-01

Question asked by the operator: which parts of the search result page do
readers actually use, so the page can keep only what serves them (YAGNI,
KISS)? Companion to the 30-day audience audit and the page-value audit run the
same day.

**Outcome:** the operator approved the simplification on 2026-12-01; it is
[brief 24](../design/mockups/briefs/24-result-page-essentials.md).

**Period:** 2026-09-02 → 2026-12-01 (Plausible `period=custom`, 90 days).
**Consented sessions only**: every figure is a floor, not the audience. At
these volumes, read ranks and ratios, not exact counts.

**Main limit.** Plausible measures pages, page-level scroll depth and the
events in `src/lib/analytics/trackEvent.ts`. It does **not** measure which
block of a result page was seen. Most blocks carry no event at all (listed in
§4). Where a block is unmeasured, this report says so and ranks nothing.

## 1. Traffic on result pages

| Surface                                | Visitors | Pageviews | Bounce | Time on page |     Scroll | Exit rate |
| -------------------------------------- | -------: | --------: | -----: | -----------: | ---------: | --------: |
| Search page `/fr/atlas/recherche?q=`   |      274 |       489 |    28% |          63s |        69% |       30% |
| Name addresses `/recherche/<nom>` (23) |       57 |        84 |      — |  113s (avg.) | 65% (avg.) |         — |

Name addresses with 100% bounce on entry: `kourouma` (4), `coulibaly` (2),
`compaoré` (2). Devices on result pages: **mobile 305 visitors (82%)**,
bounce 42%, 211s visit; desktop 64, bounce 26%, 788s; tablet 1.

Most searched terms (`search:submit`, property `query`, 90 days; 160 of the
submitting visitors carry no recorded query):

| Query                           | Visitors | Searches |
| ------------------------------- | -------: | -------: |
| peul                            |       13 |       25 |
| lingala                         |       13 |       18 |
| bantou, guinée                  |   4 each |   4 each |
| amazigh (+ « berbères »)        |        6 |       12 |
| mandé / mande                   |        6 |        7 |
| cameroun, côte d'ivoire, traoré |   3 each |      3–6 |

## 2. Blocks of a result page, top to bottom

Read from the production HTML of `/fr/atlas/recherche/mandé`, `peul`,
`lingala` on 2026-12-01.

| #   | Block                                                             | Measured use (90 days, result pages)                                                             |
| --- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 1   | Search field + results list / suggestions                         | `search:submit` 255 visitors · `search:result_click` surface `serp` **102 visitors, 156 clicks** |
| 2   | Head: name, type, one-paragraph answer, « Voir aussi » counts     | `answer` 4 clicks · lens bar: not measured                                                       |
| 3   | Forms of the name + one-line summary                              | not measured                                                                                     |
| 4   | Timeline, newest to oldest (incl. « Ailleurs à la même époque »)  | `timeline` **22 visitors** · source markers in the timeline **13 visitors, 17 clicks**           |
| 5   | « Origine la plus ancienne connue » + « Voir l'autre récit »      | toggle not measured                                                                              |
| 6   | « Avant le nom … »                                                | not measured                                                                                     |
| 7   | « Fin de ce que nos recherches retracent … »                      | static sentence                                                                                  |
| 8   | Video card                                                        | not measured                                                                                     |
| 9   | « Les sources du nom … » (chips + list, « Voir le récit »)        | « Voir le récit » not measured · outbound source links 12 visitors, all surfaces combined        |
| 10  | Blocks 2–9 **repeated for each other entity** answering the query | `timeline_short` 2 visitors                                                                      |
| 11  | « Voir la fiche complète » links (one per entity)                 | not measured as an event                                                                         |
| 12  | « Ce que nous ne savons pas encore » (two lines per entity)       | static                                                                                           |
| 13  | Statement + « Signaler une erreur / Proposer une source »         | `report:open` **3 visitors** in 90 days                                                          |
| 14  | « Poursuivre avec un autre nom »                                  | `next` **2 visitors**; `fiche:related_click` on result pages: 0                                  |

On `mandé`, block 10 repeats twice (Mandinka, Maninkakan): **three timelines
and three source blocks** on one mobile page. On `lingala`, twice (language
and people).

## 3. Findings

1. The result page is used **as a search tool first**: the results list is
   the most clicked thing on it (102 visitors), five times the timeline
   (22). That is consistent with a 30% exit rate and 69% scroll.
2. Inside the answer, the **timeline is the only measured reading surface**
   (22 entity clicks, 13 readers opening a source marker in it).
3. **Everything below the oldest origin has near-zero measured use**: 3
   reports opened, 2 « Poursuivre » clicks, 2 short-timeline clicks in 90
   days. Most of it is also unmeasured, so this is weak evidence of absence,
   not proof.
4. Average scroll (65–69%) means a typical reader never reaches the last
   third of the page, where blocks 11–14 sit. On a three-entity page like
   `mandé`, the last third is mostly the repeated threads.
5. 82% of readers are on mobile, where they bounce more and stay a quarter
   as long as on desktop. Every repeated block costs most on mobile.
6. The in-timeline source marker already gives each claim's sources « one
   click away » (doctrine §1, point 4); the full sources block repeats them.

## 4. Not measured (to instrument before or with the change)

« Voir l'autre récit », « Ailleurs à la même époque », « Avant le nom »
reach, the video card, « Voir le récit » in the sources block, the lens bar,
« Voir la fiche complète », and whether a reader reaches each block
(`ReadingDepthProbe` runs on fiches only, not on result pages).

## 5. Handoffs

### For /ethniafrica-experience-optimizer

- Candidate simplification, to be drawn on the site boards first
  (`docs/design/mockup-first-workflow.md`), mobile 430 first:
  - keep: search field, head + forms, timeline down to the oldest origin and
    « Avant le nom » (doctrine §1.1), in-timeline source markers, one
    contribution link;
  - fold the full sources block behind one line (« 5 sources ») — the
    markers already carry them;
  - replace the repeated threads (block 10) by one line of links to the
    other entities' own addresses; each keeps its full story there;
  - merge « Ce que nous ne savons pas encore » into the origin line, which
    already says the oldest known trace;
  - drop « Poursuivre avec un autre nom » (2 clicks / 90 days);
  - video card: decide on the boards; unmeasured.
- Add a `ReadingDepthProbe` (or a block-reach event) to result pages in the
  same change, test-first, so the next audit can rank blocks.

### For /ethniafrica-content-strategist

- Peul and Lingala lead the searches; Mandé, Amazigh, Bantou and Guinée
  follow. Posts pointing to these name addresses land on the simplified page.
