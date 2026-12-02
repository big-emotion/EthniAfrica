# Brief 24 — The result page keeps only what readers use

Read [`README.md`](README.md), [`15-result-page-shorter.md`](15-result-page-shorter.md)
and [`../../mockup-first-workflow.md`](../../mockup-first-workflow.md) first.
Written 2026-12-01. Status: **boards approved by the operator on 2026-12-01
and recorded (see « Approved boards »).**

## Why

The operator asked for a result page reduced to its essentials (YAGNI, KISS),
decided by measurement rather than impression. The measurement is
[`docs/audience/result-page-audit-2026-12-01.md`](../../../audience/result-page-audit-2026-12-01.md)
(Plausible, 90 days, consented sessions only):

- 82 % of result-page readers are on mobile.
- The results list is the most clicked thing on the page (102 visitors), the
  timeline next (22 entity clicks, 13 readers opening a source marker).
- Below the oldest origin, measured use is close to nothing in 90 days:
  3 « Signaler » opened, 2 « Poursuivre avec un autre nom » clicks, 2 clicks
  on the other subjects' short threads.
- Average scroll stops at 65–69 %: the last third of the page is not reached.
  On a name that answers several subjects (`mandé`: three threads and three
  source blocks), that last third is mostly the repeated threads.

Most blocks below the origin carry no analytics event, so their low use is
weak evidence, not proof. The implementation adds the measurement (below) so
the next audit can confirm or reverse this.

## Decisions the operator took on 2026-12-01

1. **The first subject keeps its whole story**: the head, the forms of the
   name, the timeline down to the oldest known origin, « Avant le nom » behind
   « Voir l'autre récit », and the source marker on each account. The
   self-name hand-off (brief 11) stays.
2. **What is still unknown closes the timeline.** The end line
   (« Fin de ce que nos recherches retracent… ») now carries the subject's
   declared silences, written as before. A silence that only repeats the
   origin tile (« Aucune trace … plus ancienne que 1867 ») is dropped: the
   tile already says it.
3. **The sources fold behind one line**, « + Les sources du nom X · N
   sources », closed by default. Each claim's sources stay one click away
   through the marker in the timeline (doctrine §1, point 4); the list is the
   same as brief 15's.
4. **The other subjects of the name become links.** « Le nom X désigne
   aussi » lists each other subject with its kind, and leads to its own
   address, where its full story is told. This replaces their full threads and
   source blocks, and the earlier « Ce nom désigne aussi » tile. The
   operator chose this over the search-result charter's rule that every
   subject keeps its blocks visible; the charter is amended in the same change
   (« Several subjects, one name »).
5. **Removed**: the video card under the timeline, the closing band (« Ce que nous ne savons
   pas encore », the « Nous pensons… » statement, the thesis placeholder, the
   « Signaler / Proposer » box) and « Poursuivre avec un autre nom ».
6. **One fiche button and one quiet contribution link** end the answer: the
   first subject's « Voir la fiche complète » (the page's one solid action)
   and « Proposer une source ». Where brief 21 is implemented, that link opens
   its form, as the page-end pair did; the page-end « Signaler une erreur »
   goes, since each passage carries its own comment footer there.

## Out of scope

- The reaction and discussion buttons drawn on the operator's working canvas
  belong to the block-comments work (brief 21 and its 2026-12-01 revision).
  The recorded boards leave them out; the `search-state-comments-*` boards are
  not changed here.
- Pages with no name answer (`search-unknown`, `search-state-typo`,
  `search-state-related`, `search-state-recorded`, `search-state-fiches`,
  `search-entry`) keep their boards.
- The fiches (people, language, family, country, name) keep their own source
  blocks and closing bands.
- The order in which subjects answer a name is unchanged: the first subject
  is the one the search already puts first.

## Measurement that ships with the implementation

The result page gets a per-block reach event (the `fiche:depth` probe runs on
fiches only today) and events on the sources fold and on each « désigne
aussi » link, added to the closed union in `src/lib/analytics/trackEvent.ts`,
test first.

## Aligned with brief 23 on 2026-12-02

[Brief 23](23-one-page-per-subject.md) keeps a result page only for a name
that several subjects share; a name with a single subject hands over to the
subject's own page. On 2026-12-02 the operator decided that:

- **Only the boards of shared names are changed here** (`search-mande-essentials`, `search-bassa`,
  `search-congo`). The boards of single-subject names (`search-peul`,
  `search-peul-night`, `search-state-competing`, `search-state-long-traore`,
  `search-state-nodate`, `search-state-thin`,
  `search-state-peul-fulbe-open`) stay as recorded: those pages become the
  single page of brief 23, which follows decisions 1 to 6 above.
- **The shorts are removed from the site** with the discoveries (ETNI-2205);
  they no longer stand in for the video card. « Récits » and « Jeux » go with
  them, so the « Voir aussi » row of the boards loses those entries when
  ETNI-2205 lands. What remains of that row is decided with ETNI-2214.

## Approved boards

Drawn on a separate canvas (« EthniAfrica — page de résultat simplifiée »),
approved 2026-12-01, recorded in [`../site/`](../site/README.md):

- new `search-mande-essentials-430`, `-768`, `-1440`, the approved drawing,
  without the reaction buttons;
- `search-bassa` and `search-congo` at 430, 768 and 1440, changed to the
  same rules;
- `ea-live.css`, record layer: `.ea-sources-fold`, `.ea-also-list`,
  `.ea-also-link`, `.ea-propose-link`.

The `$preview` heights of the changed boards still record the longer pages;
the canvas frame is taller than the drawing until a board is opened and
resized there.
